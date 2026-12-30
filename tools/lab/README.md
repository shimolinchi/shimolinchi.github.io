# 交互实验室

主页从 `src/lab/studio.bin` 读取连杆截面、静态关节姿态和预烘焙的环境遮蔽。两个 xArm7 实例共用一组尺寸，分别配 Wuji Hand 和 XHAND1。CIMI 展台使用 LEAP Hand 与 Wuji Hand。人物、键鼠和显示器仍各自加载原有的压缩资产。网页中的姿态、操作台、配色和软物体形变均为展示用途，不能用于硬件控制或作为实验结果。

## 模型与加载

构建时，`vite.config.ts` 只复制 `publicFiles` 中的静态文件。历史模型留在仓库。人物和桌面物件的五个 GLB 由 `src/lab/resources.ts` 单独引用，构建时无损压缩，再由 `src/lab/model.ts` 解包给 GLTFLoader。入口视角决定首次加载的物件，切换到自由视角会补齐整间实验室。4K 纹理只在靠近显示器时请求。

修改资源后运行 `npm run build` 和 `uv run tools/check_site.py`。检查下载量时，使用支持 HTTP 压缩的服务器，区分构建目录大小和浏览器实际收到的字节数。

## 更新场景

在项目根目录执行以下命令。普通网站构建直接使用已经烘焙的数据，只需要根目录依赖。

```sh
npm ci
npm ci --prefix tools/lab
npm run --prefix tools/lab build
npm run build
```

`src/lab/layout.json` 统一保存墙面、窗户和各实验台的位置。两台机械臂以底座为原点，CIMI 和工具柜以台面中心的地面投影为原点。项目镜头、屏幕和标牌跟随对应的原点。房间几何和桌柜细节分别在 `src/lab/geometry.mjs` 和 `src/lab/furniture.mjs` 中。

改动几何或姿态后重新烘焙，保证每组顶点与光照数据顺序一致。相机位置和取景范围分别位于 `src/shots.ts` 与 `src/CameraRig.tsx`。运行 `node tools/check_motion.mjs` 检查镜头路径和房间边界。调整全景时，同时更新不含界面元素的 `public/workspace.webp`。

## 重新量取机器人模型

渲染页面和重新烘焙都无需原始 CAD 文件。只有更改手型、姿态或来源时才需要下面的步骤。脚本使用 Python 3.12、NumPy、SciPy 和 trimesh，三份输入按顺序为

1. ScissorOperator 的 `assets/leap_hand/leap_hand_16dof.urdf`，归一化关节名的 [LEAP Hand v1](https://github.com/leap-hand/LEAP_Hand_Sim)。
2. TrajTrackingRL 中 `xarm7_wuji_right_description/xarm7_wuji_right.urdf`，包括 [xArm7](https://github.com/xArm-Developer/xarm_ros)、腕部转接件和 [Wuji 右手](https://github.com/wuji-technology/wuji-hand-description)。机械臂按原连杆与关节界面尺寸拟合，毫米尺寸保存在 `src/lab/xarm.mjs`。
3. [RobotEra XHAND1 MH2.25](https://github.com/roboterax/xhand1/blob/bbe9d1a9c5d291b6f37230707119ab635d08e7d4/DOWNLOADS.md) 解压后的 `xhand_right/urdf/xhand_right.urdf`。在开放台上使用轴向转接座连接 xArm7。

保留 URDF 的相对网格路径与关节顺序。用实际路径替换命令中的三个参数。

```sh
python3 tools/lab/robots.py LEAP_URDF XARM_WUJI_URDF XHAND_URDF
npm run --prefix tools/lab build
```

脚本读取各手指与掌部的视觉网格，测量截面中心和半径，按 URDF 计算关节坐标。截面半径的单位是 0.1 mm。结果写入 `assets/lab-profiles.json`，AGenCode 显示屏使用同一 XHAND1 姿态的投影轮廓 `src/xhand-profile.json`。来源和许可文件随站点一起保存在 `public/models/v3/lab-credits.txt`。

两只手都随 xArm7 的 `link7` 一起转动。ZIP 的 `zipHand` 已包含 URDF 的固定关节，转接件按原模型的直角弯架和两端安装面拟合。XHAND1 沿末端局部 Z 轴安装在 16 mm 转接座上，球心和形变方向也使用腕部坐标。修改展示姿态时，在 `robots.py` 调整关节角并重新导出、烘焙，同时复核指尖和物体的间距。

## CIMI 联合实验台

后区使用 [CIMI 发布仓库](https://github.com/ariszxxu/CIMI/tree/b0d678f40ead973098d0296bc564409c3802f129) 的右手 LEAP、左手 Wuji 和各自的 FingerEye 指尖装配。保留仓库的相对路径，用 Python 运行 `python3 tools/lab/cimi.py /path/to/CIMI`，生成 `assets/cimi-profiles.json`，然后重新烘焙。接触面按 CAD 平面和薄片尺寸拟合，指尖根部相机参考[论文补充材料第 I-A 节](https://nus-lins-lab.github.io/CIMIWeb/supplement.pdf)，墙上工程图取自两只手的投影。手的展示姿态和力曲线均为示意。前区的 ZIP 仍独立使用原来的右手。

全景入口为 `#overview`，后区为 `#rear`。直接点按模型或用 Tab 选择物件，按 Enter 前往对应视角。`#cimi` 展示整张实验台，`#force` 放大同一台上的数采设备。点击数采模型可在两种视角之间切换。

## 数采设备与受力回放

后区数采设备由 `src/lab/photon.mjs` 按 Photon v1 右手数采装配的外形和尺寸拟合。手背组件包含多面定位方块、腕带、支架和三处相机模组。下方四个指端模块分别对应无名指、中指、食指和拇指。托架、接线及指套排布用于展示，不作为硬件装配图。

指套以接触面中心为原点，单位为毫米。拇指使用较宽的壳体，其余三指共用一组截面。沿指孔深度每 4 mm 记录截面中心和两条半轴，按 2 mm 间距生成内壁纹路。拇指、食指的定位方块装在两侧，中指和无名指使用左右相反的长支架。修改结构或摆放后要重新烘焙阴影。

屏幕和回放素材在 `src/lab/media`。两份 WebP 帧图来自工作台同一段位姿还原预览，默认显示包含手背的整体视角，可切换到双指特写。这段记录只有手背、食指和拇指的位姿，以及食指和拇指的受力。

每份图左上角保存完整的 768 × 424 首帧。从像素行 432 开始，按 5 列、4 行排列各帧中包含运动的矩形区域，首格留空。矩形需要覆盖所有帧里的指套、手背、轨迹和受力箭头。相对时间和矩形坐标存于 `src/ContactReplay.tsx`。更换回放时同步更新两个视角、坐标、时间表和屏幕封面，保持两组图同帧对齐。

指套外壳、支架和回放中的指套统一为白色。蓝色箭头表示法向力 Fz，紫色箭头表示平面内力矩 Mxy。箭头采用显示缩放，不能直接读出物理量。网页只播放渲染画面，不连接设备。不要在前端资源中包含实验标识、主机信息、原始传感记录或工作台源码。
