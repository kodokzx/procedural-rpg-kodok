const params = new URLSearchParams(location.search);

/** Set after the GPU dropped the page's WebGL context once; the next load draws in the lighter mode. */
export const LITE_FLAG = 'brushwild:lite';

function storedLite() {
  try { return localStorage.getItem(LITE_FLAG) === '1'; } catch { return false; }
}

/**
 * Built-in laptop graphics (Intel UHD/Iris), phone GPUs and software renderers cannot keep up with the full-quality
 * raymarch: on an Intel UHD 630 under Chrome's Direct3D 11 the first full-quality frames take so long that Windows
 * resets the GPU, WebGL loses its context, and the page stays white. Those get the lighter mode from the start.
 */
function weakGpu() {
  if (params.has('lite')) return params.get('lite') !== '0';
  if (storedLite()) return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return /intel|uhd|iris|hd graphics|swiftshader|llvmpipe|software|mali|adreno|powervr|apple gpu/i.test(name);
  } catch {
    return false;
  }
}

export const DEVICE = {
  touch: params.has('touch') ? params.get('touch') !== '0' : matchMedia('(pointer: coarse)').matches,
  weakGpu: weakGpu(),
};
