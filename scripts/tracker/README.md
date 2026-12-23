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
- Epoch General ECI 下载当前拟合的历史序列，METR 分别读取 1.0、1.1 公开 YAML。模型发布时间轴会反映事后补测与重新拟合的结果。
- Erdős 读取 Epoch 原始 ZIP，另外录入按预算和方法区分的扩展研究。FrontierPhysics 读取 BenchFlow 审计榜、论文与 Feynman 报告。RSI 读取 Vals 公开页面的数据资产，另存旧版五任务记录。
- BEHAVIOR 读取 2025 归档及 2026 公开榜和验证成绩。Table30 读取 V1 和 V2，部分任务不计算纪录。LIBERO-Plus 读取维护者排行榜，原版 LIBERO 及补充论文以人工核对为主。榜单和补录共用各自指标的状态，成功时间表示该指标自动部分最后通过采集校验的时间。
- 各记录的 url 指向成绩来源。release、evaluated、submitted、published 依次表示模型发布、测评、提交、成绩公布。原始日期缺失时留空。每源隔离运行并超时退出，网络错误与限流退避重试，异常类型公开，详细原因留在本地。

## Paw 每日更新

Paw 使用已配置的 OpenClaw Gateway 命令任务 `instap-reports-ai-tracker`。调度按 `Asia/Shanghai` 每天 08:00 整点运行，关闭错峰和消息投递。Gateway 随用户登录启动，重启后需要登录。它在采集前以非阻塞方式获取 `scheduler.pid` 文件锁，并把锁传给 `daily.sh`。如果原有的 `scheduler.py` 仍在运行，它持有同一把锁，Gateway 记录跳过。原进程退出后由 Gateway 接手。不要同时启用下文的独立原生服务或直接运行发布脚本，二者都不会检查这把锁。

```sh
cd "$HOME/Library/Application Support/InstapReports/ai-tracker"
openclaw cron list --all --json | jq '.jobs[] | select(.name=="instap-reports-ai-tracker") | {id,enabled,schedule,state}'
tail -10 scheduler.log
tail -15 daily.log
```

回退前用 `openclaw cron disable` 加上核对过的任务 ID 停用持久任务，并核实原调度进程是否仍持有锁。只撤回图表改动时无需调整采集任务。

## 其他安装方式

在已登录、时区为 Asia/Shanghai 的 Paw 上运行 bash scripts/tracker/install.sh。脚本将运行环境、数据、日志和 plist 独立保存在用户的 Library/Application Support/InstapReports/ai-tracker 下，向当前 GUI 域注册 08:00 日历任务。系统休眠可能延迟执行。通过签名应用的 SMAppService 注册，成功后系统在用户登录时重新加载。若系统提示需要许可，请在登录项设置中核对 Instap Tracker。远程使用项目已有的 tzhu@maru SSH 授权，单独原子发布 /var/www/reports/scripts/ai-tracker.json。两种站点部署都排除 scripts 目录。每日调用完成后比对线上文件和本地快照。页面在实时文件不可用时退回随站快照。

```sh
job="gui/$(id -u)/net.instap.reports-ai-tracker"
launchctl print "$job"
launchctl kickstart "$job"
tail -30 "$HOME/Library/Application Support/InstapReports/ai-tracker/daily.log"
```

如果在非桌面会话无法连接 Service Management，可在独立运行目录内使用以下备用调度。它按北京时间触发，休眠后补跑，通过文件锁防止重复启动。它不能在系统重启后自行恢复。只选一种调度模式，切换前先核对 scheduler.pid 对应的进程命令并终止该备用进程。

```sh
cd "$HOME/Library/Application Support/InstapReports/ai-tracker"
nohup .venv/bin/python -u scheduler.py --run-now >>scheduler.log 2>&1 </dev/null &
tail scheduler.log
```

回退时用 "$HOME/Library/Application Support/InstapReports/ai-tracker/Instap Tracker.app/Contents/MacOS/Tracker" unregister 注销服务，或停止已核实的备用调度进程，核对 previous.json 后用 daily.sh 中的发布步骤单独恢复该快照，站点代码经 revert PR 回退。不要将本机日志、SSH 配置或虚拟环境提交到仓库。
