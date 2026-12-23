# AI 能力追踪

Python 3.12，使用独立虚拟环境和 requirements.txt。仓库根目录执行以下命令。

```sh
python3.12 -m venv .venv
uv pip install --python .venv/bin/python -r scripts/tracker/requirements.txt
.venv/bin/python scripts/tracker/update.py --output /private/tmp/new-tracker.json
.venv/bin/python -m unittest discover -s scripts/tracker
node scripts/test-ai-tracker.mjs
node scripts/test-tracker-curves.mjs
node scripts/test-tracker-window.mjs
node scripts/test-tracker-brands.mjs
npm run build
npm run preview
```

用 Playwright 打开预览首页后分别执行 scripts/test-ai-tracker-playwright.js 与 scripts/test-tracker-interactions.js 中的函数，后者需 Chromium 触摸模拟。正式回填可省略 --output，写入 public/data/ai-tracker.json。重复抓取只推进成功时间，fetched 表示该记录最后新增或修订的时间。重建基线请写入新文件并复核差异。历史汇总按协议、单位、环境、厂商、模型、推理设置、评测类型和已知事件日期去重。相同键的官方订正替换旧成绩，来源消失或失败时保留历史。设置或日期订正需要人工核对旧条目。没有日期的数据仅进明细。

## 来源与边界

- AA 每天重读 MiniMax、Meta、InclusionAI 的指定模型卡，并解析 MiniMax-M4 模型页的 v5.1 成绩；页面读取或解析失败时 AA 源报错并保留既有记录，不补写默认分数。其余为历史文章和报告选录，新增模型卡及公告需人工登记。没有调用商业榜单 API。
- Epoch General ECI 下载当前拟合的历史序列，METR 分别读取 1.0、1.1 公开 YAML。模型发布时间轴会反映事后补测与重新拟合的结果。METR 2026-11-20 季度更新把 TH1.1 与新的 TH2 任务集合并估计，尚无 YAML，general.py 登记了头图 50% 曲线的逐图 JSON（文件名含内容哈希，METR 重新发布后需重新登记），协议为「Time Horizon 2 (pooled, 50% success)」，置信区间取 95%。METR 未公布合并口径的 80% 曲线。该 JSON 未注明许可，仅取模型名、发布日期、估计值和区间并注明出处。
- bench（前沿基准）每天下载 Epoch 原始 ZIP，按 bench.py 中 BENCHMARKS 的选定口径读取 16 项基准：MMLU、GPQA Diamond、HLE、OTIS Mock AIME、FrontierMath 三个版本、ARC-AGI-1/2、OSWorld、OSWorld 2.0、Remote Labor Index、SWE-bench Verified、FrontierSWE、Terminal-Bench 2.0。每项只保留一种评测框架或设置，可识别的厂商自报一律剔除，同一模型只留最高分，分数按元数据换算为百分比。sources.bench.benchmarks 给出 EDI 难度、斜率、随机基线、上限、接替关系、所属链条和 active/historical 状态。Epoch 数据按 CC BY 4.0 署名使用；外部汇编行保留原始来源，原榜单的许可另行适用。
- ARC-AGI-3 读取 arcprize.org 排行榜页面所用的公开 JSON（media/data/evaluations.json 与 models.json），只取半私有集上的标准框架成绩，排除 Provider Adapter 和自定义系统。ARC Prize 未注明数据许可，仅引用分数并注明出处。该 JSON 读取失败时 Epoch 部分照常更新，sources.bench.warnings 记录失败类型，既有 ARC-AGI-3 记录保留。
- 顶层 protocol_status 按数据源列出每个协议的 active/historical 状态，供页面区分现行和历史口径。规则在 update.py 的 HISTORICAL 和 bench.py 中。
- Erdős 读取 Epoch 原始 ZIP，另外录入按预算和方法区分的扩展研究。FrontierPhysics 读取 BenchFlow 审计榜、论文与 Feynman 报告。RSI 读取 Vals 公开页面的数据资产，另存旧版五任务记录。
- BEHAVIOR 读取 2025 归档及 2026 公开榜和验证成绩。Table30 读取 V1 和 V2，部分任务不计算纪录。LIBERO-Plus 读取维护者排行榜，原版 LIBERO 及补充论文以人工核对为主。榜单和补录共用各自指标的状态，成功时间表示该指标自动部分最后通过采集校验的时间。
- 各记录的 url 指向成绩来源。release、evaluated、submitted、published 依次表示模型发布、测评、提交、成绩公布。原始日期缺失时留空。每源隔离运行并超时退出，网络错误与限流退避重试，异常类型公开，详细原因留在本地。

## Paw 每日更新

采集在 Paw 上由 launchd 用户级 LaunchAgent `net.instap.reports-ai-tracker` 执行，按本机时间（Asia/Shanghai）每天 08:00 运行 `daily.sh`。机器在 08:00 处于休眠时，launchd 会在唤醒后补跑一次；它属于用户登录会话，Paw 重启后需要登录用户。不使用 OpenClaw 或其他调度器，只保留这一种方式。

安装与更新是同一个命令。每次合并 `scripts/tracker` 的改动后，在 Paw 上用该提交的副本重新运行一次，把脚本同步到运行目录。重装会中断正在运行的采集，避开 08:00 前后：

```sh
bash scripts/tracker/install.sh
launchctl kickstart gui/$(id -u)/net.instap.reports-ai-tracker   # 立即跑一次
```

运行目录是 `~/Library/Application Support/InstapReports/ai-tracker`，其中包括虚拟环境、`snapshot.json`、`previous.json`、`daily.log` 和 `launchd.log`。`daily.sh` 采集完成后，通过项目已有的 `tzhu@maru` SSH 授权，原子发布 `/var/www/reports/scripts/ai-tracker.json`，并比对线上文件与本地快照。两种站点部署都排除 `scripts` 目录。页面在实时文件不可用时，退回随站快照。

```sh
launchctl print gui/$(id -u)/net.instap.reports-ai-tracker | grep -E 'state|last exit'
tail -15 "$HOME/Library/Application Support/InstapReports/ai-tracker/daily.log"
```

回退：先执行 `launchctl bootout gui/$(id -u)/net.instap.reports-ai-tracker` 停用任务，然后核对 `previous.json`，再用 `daily.sh` 中的发布步骤单独恢复该快照。站点代码通过 revert PR 回退。不要将本机日志、SSH 配置或虚拟环境提交到仓库。
