export const EARTH_VERTEX = `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const EARTH_FRAGMENT = `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uWaterMap;
  uniform vec3 uSunDir;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPosition);
    vec3 L = normalize(uSunDir);

    float ndotl = dot(N, L);
    float ndotv = max(dot(N, V), 0.0);

    vec3 dayTex = texture2D(uDayMap, vUv).rgb;
    vec3 nightTex = texture2D(uNightMap, vUv).rgb;
    float waterMask = texture2D(uWaterMap, vUv).r;

    float dayFactor = smoothstep(-0.16, 0.38, ndotl);
    float nightFactor = smoothstep(0.28, -0.18, ndotl);
    float twilight = smoothstep(-0.24, 0.04, ndotl) * smoothstep(0.30, -0.02, ndotl);

    vec3 dayColor = dayTex * vec3(0.82, 0.92, 1.06);
    float diffuse = max(ndotl, 0.0);
    vec3 litDay = dayColor * (0.12 + diffuse * 1.08);

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 46.0) * waterMask * smoothstep(0.0, 0.32, ndotl);
    litDay += vec3(0.54, 0.84, 1.0) * spec * 0.42;

    vec3 nightBase = dayTex * vec3(0.036, 0.068, 0.145) + vec3(0.006, 0.015, 0.036);

    float cityIntensity = max(nightTex.r, max(nightTex.g, nightTex.b));
    float cityGlow = pow(clamp(cityIntensity * 1.55, 0.0, 1.0), 0.88);
    vec3 deepAmber = vec3(1.0, 0.62, 0.20);
    vec3 warmGold = vec3(1.0, 0.82, 0.44);
    vec3 brightCore = vec3(1.0, 0.97, 0.86);
    vec3 cityColor = mix(deepAmber, warmGold, smoothstep(0.10, 0.52, cityGlow));
    cityColor = mix(cityColor, brightCore, smoothstep(0.56, 0.94, cityGlow));
    vec3 nightLights = cityColor * cityGlow * 2.45 * nightFactor;

    vec3 surface = mix(nightBase, litDay, dayFactor) + nightLights;

    surface += vec3(0.08, 0.34, 0.72) * twilight * 0.18;

    float fresnel = pow(1.0 - ndotv, 3.6);
    float sunRim = smoothstep(-0.32, 0.48, ndotl);
    vec3 deepBlue = vec3(0.06, 0.34, 0.82);
    vec3 horizonCyan = vec3(0.34, 0.82, 1.0);
    vec3 innerAtmo = mix(deepBlue, horizonCyan, pow(fresnel, 1.35));

    float shadowRim = pow(1.0 - ndotv, 4.8) * 0.12 * (1.0 - sunRim);
    surface = mix(surface, innerAtmo * 1.05, fresnel * 0.52 * sunRim);
    surface += innerAtmo * fresnel * 0.44 * sunRim + vec3(0.06, 0.18, 0.42) * shadowRim;

    gl_FragColor = vec4(surface, uOpacity);
  }
`;

export const CLOUDS_VERTEX = `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const CLOUDS_FRAGMENT = `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDir;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPosition);
    vec3 L = normalize(uSunDir);

    float ndotl = dot(N, L);
    float ndotv = max(dot(N, V), 0.0);

    vec4 cloudTex = texture2D(uCloudMap, vUv);
    float cloudDensity = cloudTex.a * max(cloudTex.r, 0.65);

    float dayLit = smoothstep(-0.20, 0.42, ndotl);
    float rimSoft = pow(1.0 - ndotv, 2.5) * 0.38;

    vec3 cloudColor = mix(vec3(0.07, 0.19, 0.40), vec3(0.86, 0.94, 1.0), dayLit);
    cloudColor += vec3(0.24, 0.70, 0.98) * rimSoft * dayLit;

    float alpha = cloudDensity * mix(0.09, 0.50, dayLit) * uOpacity;
    gl_FragColor = vec4(cloudColor, alpha);
  }
`;

export const OUTER_ATMO_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const OUTER_ATMO_FRAGMENT = `
  uniform vec3 uSunDir;
  uniform float uOpacity;

  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewPosition;

  void main() {
    vec3 V = normalize(vViewPosition);
    vec3 N = normalize(vNormal);

    float ndotv = max(-dot(N, V), 0.0);
    float limbNdotV = 0.639;
    float h = clamp((limbNdotV - ndotv) / limbNdotV, 0.0, 1.0);

    float tightScatter = exp(-h * 12.0);
    float midScatter = exp(-h * 5.2) * 0.36;
    float outerMist = exp(-h * 2.5) * 0.11;
    float edgeKill = smoothstep(0.0, 0.34, ndotv);

    float intensity = (tightScatter * 0.85 + midScatter + outerMist) * edgeKill;

    float sunDot = dot(normalize(vWorldNormal), normalize(uSunDir));
    float sunFactor = 0.03 + 0.97 * pow(smoothstep(-0.26, 0.68, sunDot), 1.35);

    vec3 horizonWhiteCyan = vec3(0.58, 0.90, 1.0);
    vec3 midCerulean = vec3(0.10, 0.54, 0.92);
    vec3 deepSpaceBlue = vec3(0.04, 0.20, 0.56);

    vec3 col = mix(horizonWhiteCyan, midCerulean, smoothstep(0.0, 0.22, h));
    col = mix(col, deepSpaceBlue, smoothstep(0.16, 0.66, h));

    float alpha = clamp(intensity * sunFactor * 0.95, 0.0, 0.84) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const STAR_VERTEX = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uProgress;

  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aTint;

  varying vec3 vTint;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.z += uProgress * 2.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float dist = max(-mvPosition.z, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / dist), 1.0, 5.0);

    float twinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase);
    float depthFade = smoothstep(1.5, 6.0, -mvPosition.z) * smoothstep(55.0, 12.0, -mvPosition.z);

    vTint = aTint;
    vAlpha = twinkle * depthFade * 0.82;
  }
`;

export const STAR_FRAGMENT = `
  varying vec3 vTint;
  varying float vAlpha;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.04, d);
    float glow = pow(core, 2.2);
    gl_FragColor = vec4(vTint, glow * vAlpha);
  }
`;
