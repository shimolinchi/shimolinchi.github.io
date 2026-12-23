# 交互实验室

主页从 `src/lab/studio.bin` 读取连杆截面、静态关节姿态和预烘焙的环境遮蔽。两个 xArm7 实例共用一组尺寸，分别配 Wuji Hand 和 XHAND1。CIMI 展台使用 LEAP Hand 与 Wuji Hand。人物、键鼠和显示器仍各自加载原有的压缩资产。网页中的姿态、操作台、配色和软物体形变均为展示用途，不能用于硬件控制或作为实验结果。

## 更新场景

在项目根目录执行以下命令。普通网站构建直接使用已经烘焙的数据，只需要根目录依赖。

```sh
npm ci
npm ci --prefix tools/lab
npm run --prefix tools/lab build
npm run build
```

在 `src/lab/geometry.mjs` 中调整布局，在 `src/lab/furniture.mjs` 中调整桌柜和工具。改动几何或姿态后重新烘焙，保证每组顶点与光照数据顺序一致。相机和标记坐标分别位于 `src/shots.ts` 与 `src/App.tsx`。调整全景时，同时更新不含界面元素的 `public/workspace.webp`。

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
