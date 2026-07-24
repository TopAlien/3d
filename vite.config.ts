import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';

/** Cesium npm 包内需要随应用发布的静态资源根目录。 */
const CESIUM_SOURCE_PATH = 'node_modules/cesium/Build/Cesium';
/** Cesium 静态资源在构建产物中的目录，同时也是浏览器运行时的访问路径。 */
const CESIUM_STATIC_DIRECTORY = 'cesium';
/** vite-plugin-static-copy 4 会保留源路径，复制时需移除 Cesium 资源根目录的层级。 */
const CESIUM_SOURCE_PATH_SEGMENT_COUNT = CESIUM_SOURCE_PATH.split('/').length;

export default defineConfig({
  plugins: [
    vue(),
    viteStaticCopy({
      targets: [
        {
          src: `${CESIUM_SOURCE_PATH}/Workers/**/*`,
          dest: CESIUM_STATIC_DIRECTORY,
          rename: { stripBase: CESIUM_SOURCE_PATH_SEGMENT_COUNT },
        },
        {
          src: `${CESIUM_SOURCE_PATH}/ThirdParty/**/*`,
          dest: CESIUM_STATIC_DIRECTORY,
          rename: { stripBase: CESIUM_SOURCE_PATH_SEGMENT_COUNT },
        },
        {
          src: `${CESIUM_SOURCE_PATH}/Assets/**/*`,
          dest: CESIUM_STATIC_DIRECTORY,
          rename: { stripBase: CESIUM_SOURCE_PATH_SEGMENT_COUNT },
        },
        {
          src: `${CESIUM_SOURCE_PATH}/Widgets/**/*`,
          dest: CESIUM_STATIC_DIRECTORY,
          rename: { stripBase: CESIUM_SOURCE_PATH_SEGMENT_COUNT },
        },
      ],
    }),
  ],
  define: {
    CESIUM_BASE_URL: JSON.stringify(`/${CESIUM_STATIC_DIRECTORY}/`),
  },
});
