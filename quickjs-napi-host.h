// The part of Node-API that upstream does not have yet, and what a host needs
// for the rest of node_api.h: buffers, async work and thread-safe functions are
// its own, since they depend on its event loop.
//
// Part of quickjs.c, in a file of its own so that upstream merges cleanly.

NAPI_EXTERN
napi_status node_api_post_finalizer(node_api_basic_env basic_env,
                                    napi_finalize finalize_cb,
                                    void *finalize_data, void *finalize_hint)
{
    napi_env env = (napi_env)basic_env;
    NapiExternal *e;

    if (!env || !finalize_cb)
        return js_napi_err(env, napi_invalid_arg);
    if (!env->ctx) {
        finalize_cb(env, finalize_data, finalize_hint);
        return js_napi_err(env, napi_ok);
    }
    e = js_napi_alloc_external(env, finalize_data, finalize_cb, finalize_hint);
    if (!e)
        return js_napi_err(env, napi_generic_failure);
    env->ref_count++;
    e->is_due = true;
    list_add_tail(&e->link, &env->finalizers);
    js_napi_schedule_finalizers(env);
    return js_napi_err(env, napi_ok);
}

NAPI_EXTERN
napi_status node_api_set_prototype(napi_env env, napi_value object,
                                   napi_value value)
{
    if (!env || !object || !value)
        return js_napi_err(env, napi_invalid_arg);
    JS_NAPI_REFUSE(env);
    if (!JS_IsObject(object->v))
        return js_napi_err(env, napi_object_expected);
    return js_napi_ret(env, JS_SetPrototype(env->ctx, object->v, value->v));
}

NAPI_EXTERN
napi_status
node_api_create_object_with_properties(napi_env env, napi_value prototype_or_null,
                                       const napi_value *property_names,
                                       const napi_value *property_values,
                                       size_t property_count,
                                       napi_value *result)
{
    if (!env || !result ||
        (property_count > 0 && (!property_names || !property_values)))
        return js_napi_err(env, napi_invalid_arg);
    JSContext *ctx = env->ctx;
    JSValue obj;
    JSAtom atom;
    size_t i;

    if (!prototype_or_null) {
        obj = JS_NewObject(ctx);
    } else {
        if (!JS_IsObject(prototype_or_null->v) &&
            !JS_IsNull(prototype_or_null->v))
            return js_napi_err(env, napi_object_expected);
        obj = JS_NewObjectProto(ctx, prototype_or_null->v);
    }
    if (JS_IsException(obj))
        return js_napi_err(env, napi_pending_exception);
    for (i = 0; i < property_count; i++) {
        if (!property_names[i] || !property_values[i]) {
            JS_FreeValue(ctx, obj);
            return js_napi_err(env, napi_invalid_arg);
        }
        atom = JS_ValueToAtom(ctx, property_names[i]->v);
        if (atom == JS_ATOM_NULL)
            goto exception;
        if (JS_DefinePropertyValue(ctx, obj, atom, js_dup(property_values[i]->v),
                                   JS_PROP_C_W_E | JS_PROP_THROW) < 0) {
            JS_FreeAtom(ctx, atom);
            goto exception;
        }
        JS_FreeAtom(ctx, atom);
    }
    return js_root(env, result, obj);
exception:
    JS_FreeValue(ctx, obj);
    return js_napi_err(env, napi_pending_exception);
}

NAPI_EXTERN
napi_status node_api_is_sharedarraybuffer(napi_env env, napi_value value,
                                          bool *result)
{
    if (!env || !value || !result)
        return js_napi_err(env, napi_invalid_arg);
    *result = JS_GetClassID(value->v) == JS_CLASS_SHARED_ARRAY_BUFFER;
    return js_napi_err(env, napi_ok);
}

NAPI_EXTERN
napi_status node_api_create_sharedarraybuffer(napi_env env, size_t byte_length,
                                              void **data, napi_value *result)
{
    if (!env || !result)
        return js_napi_err(env, napi_invalid_arg);
    JS_NAPI_REFUSE(env);
    JSContext *ctx = env->ctx;
    JSArrayBuffer *abuf;
    JSValue v;

    v = js_array_buffer_constructor2(ctx, JS_UNDEFINED, byte_length, NULL,
                                     JS_CLASS_SHARED_ARRAY_BUFFER);
    if (JS_IsException(v))
        return js_napi_err(env, napi_pending_exception);
    abuf = JS_VALUE_GET_OBJ(v)->u.array_buffer;
    if (data)
        *data = abuf->data;
    return js_root(env, result, v);
}

typedef struct NapiSharedMemory {
    void *data;
    void (*cb)(void *data, void *hint);
    void *hint;
} NapiSharedMemory;

// It is given no environment, so it can run wherever the buffer dies.
static void *js_napi_free_shared_memory(JSRuntime *rt, void *opaque, void *ptr,
                                        size_t size)
{
    NapiSharedMemory *m = opaque;

    if (size == 0) {
        m->cb(m->data, m->hint);
        js_free_rt(rt, m);
    }
    return NULL;
}

NAPI_EXTERN
napi_status
node_api_create_external_sharedarraybuffer(napi_env env, void *external_data,
                                           size_t byte_length,
                                           void (*finalize_cb)(void *, void *),
                                           void *finalize_hint,
                                           napi_value *result)
{
    if (!env || !external_data || !finalize_cb || !result)
        return js_napi_err(env, napi_invalid_arg);
    JS_NAPI_REFUSE(env);
    JSContext *ctx = env->ctx;
    NapiSharedMemory *m;
    JSValue v;

    m = js_malloc(ctx, sizeof(*m));
    if (!m)
        return js_napi_err(env, napi_pending_exception);
    m->data = external_data;
    m->cb = finalize_cb;
    m->hint = finalize_hint;
    v = JS_NewArrayBuffer(ctx, external_data, byte_length, 0,
                          js_napi_free_shared_memory, m, /*is_shared*/true);
    if (JS_IsException(v)) {
        js_free(ctx, m);
        return js_napi_err(env, napi_pending_exception);
    }
    return js_root(env, result, v);
}

JSContext *JS_GetNapiContext(napi_env env)
{
    return env->ctx;
}

void *JS_GetNapiOpaque(napi_env env)
{
    return env->opaque;
}

int JS_SetNapiError(napi_env env, int status)
{
    return js_napi_err(env, status);
}

napi_value JS_NewNapiValue(napi_env env, JSValue val)
{
    napi_value result;

    if (js_root(env, &result, val) != napi_ok)
        return NULL;
    return result;
}

JSValueConst JS_GetNapiValue(napi_value value)
{
    return value->v;
}

void JS_FreeNapiEnvs(JSContext *ctx)
{
    js_napi_free_context(ctx);
}

JSValue JS_NewNapiAddon2(JSContext *ctx, JSNapiInitFunc *init, JSValueConst obj,
                         const JSNapiAddonOptions *options)
{
    napi_value exports, result;
    NapiHandleScope scope;
    napi_env env;
    JSValue val;

    env = js_napi_new_env(ctx);
    if (!env)
        return JS_EXCEPTION;
    env->api_version = options->api_version;
    env->opaque = options->opaque;
    if (options->created)
        options->created(options->opaque, env);
    val = JS_EXCEPTION;
    js_napi_open_handle_scope(ctx, &scope);
    if (napi_ok == js_root(env, &exports, js_dup(obj))) {
        result = init(env, exports); // exports or a new value
        if (!result)
            result = exports;
        if (!JS_HasException(ctx))
            val = js_dup(result->v);
    }
    js_napi_close_handle_scope(ctx, &scope);
    return val;
}
