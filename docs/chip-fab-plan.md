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
