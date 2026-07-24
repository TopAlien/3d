# 宇宙模拟器

基于 Vue3、Vite、TypeScript 与 Cesium 的交互式 3D 太阳系模拟器。

## 功能

- 3D 星场、太阳系轨道和动态行星公转。
- 播放/暂停、时间倍速、轨道显示模式和标签开关。
- 点击天体或列表项后聚焦，并展示科普介绍、直径、距日均值和公转周期。
- 移动端自适应布局，控制台与介绍面板分层显示。

## 项目预览

### 太阳系模拟

![太阳系轨道与行星信息面板](./docs/screenshots/solar-system-simulation.png)

### Turf 地理实验室

服务缓冲区：

![服务缓冲区分析](./docs/screenshots/turf-service-buffer.png)

面积与质心：

![多边形面积与质心分析](./docs/screenshots/turf-area-centroid.png)

三种中心对比：

![多边形中心、质心与质量中心对比](./docs/screenshots/turf-center-comparison.png)

### Cesium 工具实验室

雨天场景：

![Cesium 雨天场景效果](./docs/screenshots/cesium-rain-effect.png)

火灾、地图下挖与地下管道组合效果：

![Cesium 多种场景效果组合](./docs/screenshots/cesium-composite-effects.png)

## 命令

```bash
npm install
npm run dev
npm run build
```

开发服务默认地址：

```text
http://localhost:5173/
```

## 部署到 CloudBase

先复制示例配置并替换环境 ID：

```bash
cp cloudbaserc.example.json cloudbaserc.json
```

登录并部署：

```bash
npx -p @cloudbase/cli tcb login --flow device
npx -p @cloudbase/cli tcb app deploy universe-simulator --framework vite --deploy-path / --force
```
