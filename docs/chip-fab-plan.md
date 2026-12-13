# 从硅到芯片 · 3D 制造图谱

目标是让读者沿制造路线看到工件变化，拆开设备，从真实组件查到细分市场和公司财报。独立路由 /reports/2026-12-chip-fab，保留 4 月和 11 月两份报告。使用中文，与两份研究一致。模型是工艺示意，不代表某型号的 CAD 或订单清单。

## 顺序、分工与接口

主 Agent 先盘点本地报告和公开资料，定义顺序与接口，再并行启动三项复杂任务。目录 src/reports/2026-12-chip-fab。统一工序 id 按顺序为 silicon, crystal, wafer, oxidation, deposition, coat, lithography, etch, strip, implant, anneal, clean, cmp, metal, inspect, probe, dice, bond, package, test。实际存在循环、分支和贯穿全线的厂务，并非固定配方。

1. gpt-6.2-sol high，catalog.js 导出 stages 数组。每项 {id,name,machine,description,output,parts}，parts 数组每项 {name,kind,role,segment,vendors}，kind 为 组件/材料/设备，segment 为中文市场名，vendors 为公司名字符串数组。每站前 5 项对应 3D 拆件，从基础承载到上部，按物理位置与模型作者协调。标明耗材、公用系统与代表厂商，明确证据边界。
2. gpt-6.2-sol high，Scene.jsx 默认导出场景，props {stage,exploded,selected,onSelect,onExplode,resetKey}。selected 为组件索引或 -1。依赖工序与上述前五项约定。可旋转缩放，装配点击展开，点击部件联动。使用本地几何和灯光，避免外部纹理。提供 WebGL 不可用时的浏览途径。
3. gpt-6.2-sol high，Research.jsx 默认导出研究面板，props {stage,part,company,onCompany}，company 为名称或空字符串，onCompany(name) 切换。依赖目录名称。先核对站内数据、可用的 Icarus 财报和公开来源，再补市场竞争、替代、规模、增长、变化与公司历年数据。按来源和期间标注，区分制造能力、已验证供货和推测，不发布私有研报正文或凭据，不编造缺值。
4. 主 Agent 整合登记、工艺导航、搜索、拆解索引、行业与公司下钻、来源和移动端。先验收全链路与模型，再核查细分数据覆盖，记录缺口。后续按缺口补逐型号 BOM、客户认证和增量财报。

## 验收、发布和回退

检查工序和字段唯一性、组件对应关系、财务年份单位和来源，执行生产构建和数据测试。浏览器验证首屏、不同设备、旋转拆解、组件选择、搜索、行业公司往返、窄屏与无 WebGL 降级，检查控制台和截图。主 Agent 复审，问题退回原作者。仅提交本次文件及必要的文本导出。通过后按项目 main 推送触发 CI，核查 build/deploy 和线上路由、资源、交互。失败时按故障范围修复或 revert 本次提交经同一流水线恢复，不动既有 stash 和线上价格数据。

## 第二轮 · 工厂全景与三类重点设备

目标是从石英矿物出发，沿物料去向找到真实工厂，进入设备研究后能回到地图。默认打开模拟产业园，现有 step 链接保留。模拟地图按工艺布局，厂址标到城市，不使用臆测的批次和运输轨迹。矿石还原、电子级提纯、晶体、硅片、晶圆加工、晶圆测试、切割、键合、封装、终测可由同厂完成或分流。披露必须标明企业或工厂层级、产品、日期、来源。原料路线与坩埚石英区分。

1. gpt-6.2-sol high，园区可视化。FactoryMap.jsx 与独立样式，默认导出 {sites,edges,selected,onSelect,verifiedOnly}。以手绘等距矢量模拟地形、工业建筑和物流，触摸、键盘和缩放可用。与厂址作者先定节点顺序和边。
2. gpt-6.2-sol high，真实厂址和上下游披露。factoryData.js 导出 sites 数组 {id,name,short,city,company,kind,input,output,processes,steps,sources}，steps 为目录 id 数组，sources 为 {title,url} 数组，processes 为字符串数组。edges 数组 {from,to,level,label,note,url}，level 为 site/company/process，仅 site 允许声称厂际关系。route 为按工艺顺序的示例 id 数组。与地图作者同步，优先原始资料。主 Agent 集成导航、工厂详情、证据筛选、工序跳转、文本导出和测试。
3. 工厂接口确定后深化光刻、刻蚀、沉积。gpt-6.2-sol high 负责三维模型、分解动画和组件索引，主 Agent 负责核对资料、逐产品供应商及公司历史财务比较。沿用前五件与原有 URL，增加独立精细拆解层。新增数据不能把集团财务当作设备收入，季度和全年分列，区分公司和工厂关系。
4. 验收覆盖全线可达、分支、工序回跳、真实来源、模拟边不混入证实路径、模型几何及标注、财务口径、桌面和手机。按第一轮流程提交、CI 发布和线上回归。异常时修复或回退本轮提交，老设备页面可通过 step 直达。
