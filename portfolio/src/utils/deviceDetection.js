/**
 * Device detection utility for 3D performance optimization
 * Desktop-first policy: mobile/tablet routes to non-3D fallback for now.
 */

const MOBILE_REGEX = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
const WEAK_GPU_RENDERER_REGEX =
  /swiftshader|llvmpipe|softpipe|software|mesa offscreen|angle \(microsoft|basic render/i;

function hasWebGLSupport() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  return Boolean(gl);
}

function getWebGLContext() {
  const canvas = document.createElement('canvas');
  return canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
}

function isLikelyTablet(userAgent, width) {
  const isIPad = /iPad/i.test(userAgent);
  const isAndroidTablet = /Android/i.test(userAgent) && !/Mobile/i.test(userAgent);
  const largeTouchDevice = /Android|iPad/i.test(userAgent) && width >= 768 && width <= 1366;
  return isIPad || isAndroidTablet || largeTouchDevice;
}

function isLowEndHardware() {
  const cores = navigator.hardwareConcurrency || 0;
  const memory = navigator.deviceMemory || 0;
  return cores > 0 && (cores < 4 || (memory > 0 && memory < 4));
}

function getGpuInfo() {
  const gl = getWebGLContext();
  if (!gl) {
    return {
      renderer: 'unknown',
      maxTextureSize: 0,
      maxVertexUniformVectors: 0,
      tier: 'unknown',
      weak: true,
      reason: 'no_webgl_context',
    };
  }

  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = debugInfo
    ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'unknown'
    : 'unknown';
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
  const maxVertexUniformVectors = gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) || 0;

  const softwareRenderer = WEAK_GPU_RENDERER_REGEX.test(renderer);
  const weakByLimits = maxTextureSize > 0 && (maxTextureSize < 4096 || maxVertexUniformVectors < 256);

  let tier = 'mid';
  if (maxTextureSize >= 16384 && maxVertexUniformVectors >= 1024) tier = 'high';
  else if (maxTextureSize > 0 && (maxTextureSize < 8192 || maxVertexUniformVectors < 512)) tier = 'low';

  const weak = softwareRenderer || weakByLimits;
  const reason = softwareRenderer
    ? 'software_renderer'
    : weakByLimits
      ? 'low_gpu_limits'
      : 'ok';

  return {
    renderer,
    maxTextureSize,
    maxVertexUniformVectors,
    tier,
    weak,
    reason,
  };
}

export function getGPUCapability() {
  return getGpuInfo();
}

export function getDeviceType() {
  const userAgent = navigator.userAgent || '';
  const width = window.innerWidth || 0;

  if (isLikelyTablet(userAgent, width)) return 'tablet';
  if (MOBILE_REGEX.test(userAgent)) return 'mobile';
  return 'desktop';
}

export function get3DSupportInfo() {
  const deviceType = getDeviceType();
  const hasWebGL = hasWebGLSupport();
  const lowEnd = isLowEndHardware();
  const gpu = getGpuInfo();
  const mobileOrTablet = deviceType === 'mobile' || deviceType === 'tablet';
  const weakGpu = gpu.weak;

  // A capable, hardware-accelerated GPU overrides the low-end CPU/memory heuristic.
  // navigator.hardwareConcurrency and navigator.deviceMemory are deliberately
  // under-reported by privacy browsers (e.g. Brave's fingerprint "farbling" caps
  // cores at 2), which would otherwise false-positive a strong machine — e.g. an
  // RTX 3070 reporting "2 cores" as low-end. The 3D scene is GPU-bound, so when the
  // GPU is a real mid/high-tier renderer we trust it over the spoofable CPU signals.
  const strongGpu = !weakGpu && (gpu.tier === 'high' || gpu.tier === 'mid');
  const blockingLowEnd = lowEnd && !strongGpu;

  let reason = 'supported';
  if (mobileOrTablet) reason = 'mobile_tablet_deferred';
  else if (!hasWebGL) reason = 'no_webgl';
  else if (weakGpu) reason = gpu.reason;
  else if (blockingLowEnd) reason = 'low_end_hardware';

  return {
    deviceType,
    hasWebGL,
    lowEnd,
    gpu,
    weakGpu,
    supported: !mobileOrTablet && hasWebGL && !blockingLowEnd && !weakGpu,
    reason,
  };
}

export function canHandle3D() {
  return get3DSupportInfo().supported;
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}


