# 吵架对象模拟器游戏 - 项目文档

## 项目概览
吵架对象模拟器是一个基于 Next.js 的情感指导游戏，用户通过选择回应或自定义输入来哄好 AI 扮演的生气对象，提升情商和沟通技巧。游戏使用 LLM（豆包 Doubao）动态生成对话和选项，并集成 TTS 生成语音。

### 7. 用户注册和登录系统
- 用户表（users）字段：id（自增主键）、username（用户名，唯一）、password（密码，bcrypt哈希加密）、created_at（注册时间）
- 注册页面：/register，用户输入用户名和密码，注册成功后自动登录
- 登录页面：/login，用户输入用户名和密码进行登录
- 密码使用 bcrypt 加密存储（不得明文存储）
- 登录状态保存在 localStorage 中
- 开始游戏前检查用户是否已登录，未登录显示登录提示弹窗
- 首页显示登录/注册按钮或用户名和退出按钮

### 8. 游戏记录系统
- 游戏记录表（game_records）字段：id（自增主键）、user_id（关联users表）、scenario（场景名称）、final_score（最终好感度分数）、result（通关/失败）、played_at（游戏时间）
- 已登录用户完成游戏后自动保存记录
- 未登录用户不保存记录
- 用户个人页面（/profile）展示历史游戏记录
- 点击首页导航栏的用户名进入用户个人页面
- 统计信息：总场次、通关次数、失败次数、平均分

### 9. 排行榜功能
- 排行榜页面（/ranking），展示情商大师的最高成就
- 按最高好感度分数排名，显示前20名
- 每条记录显示：排名、用户名、场景、最高分数、达成时间
- 当前登录用户在排行榜上时高亮显示（带"你"标签）
- 所有人（包括未登录用户）都能看到排行榜
- 只有登录用户的成绩才会显示在排行榜上

### 10. 恋爱攻略博客
- 博客列表页面（/blog），展示文章卡片列表
- 博客详情页面（/blog/[slug]），显示完整文章内容
- 博客文章表（blog_posts）字段：id、title、summary、content、slug、created_at
- 首页导航栏添加"恋爱攻略"入口按钮
- 初始化API：POST /api/blog/init，可生成并保存文章到数据库
- 已初始化3篇恋爱攻略文章：
  - "吵架之后的黄金 30 分钟"
  - "为什么「你说得对」是最烂的回复"
  - "道歉的正确打开方式"

## 技术栈
- **Framework**: Next.js 16 (App Router)
- **Database**: Supabase (PostgreSQL)
- **Password Hashing**: bcryptjs
- **Core**: React 19
- **Language**: TypeScript 5
- **UI Components**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **LLM**: coze-coding-dev-sdk (豆包 Doubao-seed-1-8-251228)
- **TTS**: coze-coding-dev-sdk
- **Image Generation**: coze-coding-dev-sdk
- **图片生成**: html2canvas (配置 useCORS 和 allowTaint 解决 CORS 问题)

## 目录结构
```
.
├── src/
│   ├── app/
│   │   ├── game/page.tsx          # 游戏主页面（核心组件）
│   │   ├── page.tsx               # 首页
│   │   ├── register/page.tsx      # 注册页面
│   │   ├── login/page.tsx         # 登录页面
│   │   ├── profile/page.tsx       # 用户个人页面
│   │   ├── ranking/page.tsx       # 排行榜页面
│   │   ├── blog/
│   │   │   ├── page.tsx           # 博客列表页面
│   │   │   └── [slug]/page.tsx    # 博客详情页面
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── register/route.ts  # 用户注册接口
│   │       │   └── login/route.ts     # 用户登录接口
│   │       ├── game/
│   │       │   ├── start/route.ts # 启动游戏接口
│   │       │   ├── next/route.ts  # 处理下一轮对话接口
│   │       │   └── prop/route.ts  # 使用道具接口
│   │       ├── game-record/route.ts  # 游戏记录接口
│   │       ├── ranking/route.ts    # 排行榜接口
│   │       ├── blog/
│   │       │   ├── route.ts       # 博客列表/创建接口
│   │       │   ├── [slug]/route.ts # 博客详情接口
│   │       │   └── init/route.ts  # 博客初始化接口
│   │       ├── tts/route.ts       # TTS 语音生成接口
│   │       └── generate-scenario-bg/route.ts  # 场景背景图生成接口
│   ├── components/
│   │   └── ui/                    # shadcn/ui 组件
│   ├── lib/
│   │   └── text-cleaner.ts        # 文本清理工具（移除场景和动作描述）
│   ├── types/
│   │   └── game.ts                # 游戏类型定义
│   └── data/
│       ├── scenarios-detail.ts    # 场景描述数据
│       └── props.ts               # 道具配置数据
├── public/                        # 静态资源
└── package.json
```

## 构建和测试命令
```bash
# 安装依赖（仅使用 pnpm）
pnpm install

# 开发环境（热更新）
coze dev

# 构建生产版本
pnpm run build

# 启动生产环境
coze start

# 类型检查
npx tsc --noEmit
```

## 核心功能实现

### 1. 游戏流程
1. 用户在首页选择场景、对象性别、声音类型
2. **双击卡片可自动选中并进入下一步**
3. 调用 `/api/game/start` 初始化游戏
4. 用户选择选项或自定义回复
5. 调用 `/api/game/next` 处理下一轮对话
6. LLM 生成新的 AI 回复和选项
7. TTS 生成 AI 回复的语音
8. 自动播放语音（支持手动控制）
9. 游戏结束条件：
   - 好感度 < -50：失败
   - 好感度 >= 80：成功，可继续聊天
9. 道具系统：
   - 游戏失败时可使用特殊道具挽回
   - 道具不限使用次数
   - 道具类型：礼物、鲜花、蛋糕、亲吻、深刻检讨
   - 使用道具后游戏继续，AI 会根据道具类型给出相应回应

### 2. 语音自动播放
- 使用 `useEffect` 监听消息列表变化
- 当检测到新的 AI 消息且有 `audioUrl` 时自动播放
- 支持播放按钮手动控制
- 仅播放纯对话内容（使用 `text-cleaner.ts` 清理）

### 3. 分享长图功能
- 使用 `html2canvas` 生成对话长图
- 配置 `useCORS: true` 和 `allowTaint: true` 解决 CORS 问题
- 使用 `onclone` 钩子禁用外部字体，避免跨域样式表读取错误
- 容器定位：`opacity: 0; pointer-events: none; position: fixed`
- 背景色：`#ffffff`
- 图片比例：`scale: 2` 提高清晰度

### 4. 声音类型映射
- 16 种声音（男声女声各 8 种）
- 映射到 TTS speaker：
  - 女声：`zh_female_xiaohe_uranus_bigtts`, `zh_female_meilinvyou_saturn_bigtts`, `saturn_zh_female_keainvsheng_tob`
  - 男声：`zh_male_dayi_saturn_bigtts`, `zh_male_m191_uranus_bigtts`

### 5. 会话持久化
- 使用场景哈希值作为 localStorage 存储键
- 存储游戏状态：`gameState-${scenarioHash}`
- 返回游戏时恢复之前的状态

### 6. 道具系统
- 5种特殊道具可用于挽回失败的游戏
- 道具配置文件：`src/data/props.ts`
- 道具类型：
  - 🎁 礼物：+20分
  - 🌹 鲜花：+15分
  - 🍰 蛋糕：+10分
  - 💋 亲吻：+25分
  - 📝 深刻检讨：+30分
- 使用规则：道具不限使用次数
- 使用道具后会在聊天记录中显示道具消息（图标+名称）
- 点击道具按钮后立即关闭弹框，无需等待 API 响应
- 失败时在弹窗下方显示道具栏
- 使用道具失败时重新显示弹框

## 代码风格指南
- 遵循 Airbnb 编码规范
- 使用 TypeScript 严格模式
- 组件使用函数式组件 + Hooks
- 所有异步操作使用 try-catch 错误处理
- 日志使用 `console.log`（浏览器控制台）

## API 接口说明

### POST /api/game/start
**参数**:
```json
{
  "scenarioId": "1",
  "gender": "female",
  "voiceType": "gentle-female",
  "customScenarioDescription": ""  // 可选，自定义场景描述
}
```

**响应**:
```json
{
  "messages": [
    {
      "id": "ai-xxx",
      "role": "ai",
      "content": "AI 对话内容",
      "emotionState": "very-angry",
      "timestamp": 1234567890,
      "audioUrl": "https://..."
    }
  ],
  "options": [
    {"id": "opt1", "text": "选项1", "scoreChange": 5},
    ...
  ],
  "audioUrl": "https://..."
}
```

### POST /api/game/next
**参数**:
```json
{
  "gameState": { ... },  // 完整游戏状态
  "selectedOptionId": "opt1",  // 或使用 customText
  "customText": "自定义回复内容"  // 可选，自定义回复模式
}
```

**响应**:
```json
{
  "message": { ... },
  "options": [ ... ],
  "scoreChange": 5,
  "isGameOver": false,
  "audioUrl": "https://..."
}
```

### GET /api/ranking
获取排行榜：

**响应**:
```json
{
  "success": true,
  "ranking": [
    { "rank": 1, "userId": 1, "username": "情商大师", "scenario": "忘记生日", "finalScore": 95, "result": "success", "playedAt": "..." },
    ...
  ]
}
```

### POST /api/game-record
保存游戏记录：
**参数**:
```json
{
  "userId": 1,
  "scenario": "忘记生日",
  "finalScore": 85,
  "result": "success"  // "success" | "failed"
}
```

**响应**:
```json
{
  "success": true,
  "record": { "id": 1, "scenario": "...", "final_score": 85, "result": "success", "played_at": "..." }
}
```

获取游戏记录列表：
**参数**:
```
GET /api/game-record?userId=1
```

**响应**:
```json
{
  "success": true,
  "records": [
    { "id": 1, "scenario": "...", "final_score": 85, "result": "success", "played_at": "..." }
  ]
}
```

### POST /api/tts
**参数**:
```json
{
  "voiceType": "gentle-female"
}
```

**响应**:
```json
{
  "audioUrl": "https://...",
  "text": "试听文本"
}
```

### GET /api/blog
获取博客列表：

**响应**:
```json
{
  "success": true,
  "posts": [
    { "id": 1, "title": "...", "summary": "...", "slug": "...", "created_at": "..." }
  ]
}
```

### GET /api/blog/[slug]
获取博客详情：

**响应**:
```json
{
  "success": true,
  "post": {
    "id": 1,
    "title": "...",
    "summary": "...",
    "content": "...",
    "slug": "...",
    "created_at": "..."
  }
}
```

### POST /api/blog/init
初始化博客文章（使用 LLM 生成内容并保存到数据库）：

**响应**:
```json
{
  "success": true,
  "posts": [...],
  "message": "文章已生成并保存到数据库"
}
```

### POST /api/generate-scenario-bg
**参数**:
```json
{
  "title": "场景标题",
  "description": "场景描述"
}
```

**响应**:
```json
{
  "backgroundImage": "https://..."
}
```

### POST /api/game/prop
**参数**:
```json
{
  "gameState": { ... },  // 完整游戏状态
  "propType": "gift"  // 道具类型
}
```

**响应**:
```json
{
  "message": { ... },
  "options": [ ... ],
  "scoreChange": 20,
  "isGameOver": false,
  "audioUrl": "https://..."
}
```

## 安全注意事项
1. 所有 AI 生成的内容经过 text-cleaner 清理，移除潜在敏感内容
2. 禁止生成 NSFW 或不健康关系模式的内容
3. 用户输入在传递给 LLM 前进行基本验证
4. 使用环境变量存储敏感配置

## 常见问题

### 1. 语音无法播放
- 检查 `audioUrl` 是否正确
- 确认浏览器是否支持自动播放（需要用户交互）
- 检查网络连接

### 2. 分享长图失败
- 检查 `html2canvas` 是否正确安装
- 确认容器是否正确定位（`opacity: 0; pointer-events: none`）
- 查看浏览器控制台错误信息
- 确认 CORS 配置（useCORS: true, allowTaint: true）

### 3. LLM 响应异常
- 检查 `doubao-seed-1-8-251228` 模型是否可用
- 确认 API 密钥配置正确
- 查看 app.log 日志

## 更新日志

### 2026-04-13 - 新增排行榜功能
- 新增排行榜页面 /ranking，展示情商大师的最高成就
- 排行榜按最高好感度分数排名，显示前20名
- 每条记录显示：排名、用户名、场景、最高分数、达成时间
- 当前登录用户在排行榜上时高亮显示
- 所有人（包括未登录用户）都能看到排行榜
- 只有登录用户的成绩才会显示在排行榜上
- 前三名特别展示，带皇冠/奖牌图标

### 2026-04-13 - 新增游戏记录功能
- 创建 game_records 表，字段：id、user_id、scenario、final_score、result、played_at
- 已登录用户完成游戏后自动保存游戏记录
- 未登录用户不保存记录（后续可添加提示）
- 新增用户个人页面 /profile，展示用户历史游戏记录
- 统计信息：总场次、通关次数、失败次数、平均分
- 点击首页导航栏的用户名进入个人页面

### 2026-04-13 - 新增用户注册和登录功能
- 创建 users 表，字段：id（自增主键）、username（用户名，唯一）、password（密码，bcrypt哈希加密）、created_at（注册时间）
- 新增注册页面：/register，用户输入用户名和密码，注册成功后自动登录
- 新增登录页面：/login，用户输入用户名和密码进行登录
- 密码使用 bcrypt 加密存储
- 修改首页增加登录状态判断，未登录用户需先登录才能开始游戏
- 登录状态通过 localStorage 管理
- 添加 Supabase 数据库和 RLS 策略配置

### 2026-03-29 - 道具弹框关闭优化
- 点击道具按钮后立即关闭弹框，提升用户体验
- 无需等待 API 响应即可关闭弹框
- 使用道具失败时重新显示弹框

### 2026-03-29 - 道具消息展示优化
- 使用道具后在聊天记录中显示道具消息
- 道具消息包含图标和名称，格式：`🎁 礼物`
- 消息类型为用户消息，显示在右侧
- 使用函数式状态更新确保消息正确追加

### 2026-03-29 - 新增双击快速选择功能
- 首页选择性别、声音、场景时支持双击卡片
- 双击后自动选中并进入下一步
- 提升用户操作效率

### 2026-03-29 - 移除道具使用限制
- 道具现在可以不限次数使用
- 移除 `hasUsedProp` 状态和相关检查逻辑
- 允许玩家多次使用道具来挽回游戏

### 2026-03-29 - 新增道具系统
- 添加5种特殊道具（礼物、鲜花、蛋糕、亲吻、深刻检讨）
- 游戏失败时可使用道具挽回，增加好感度
- 每次游戏只能使用一次道具
- 新增 `/api/game/prop` 接口处理道具使用
- 新增 `src/data/props.ts` 道具配置文件
- 在 `types/game.ts` 中添加 `PropType` 类型定义

### 2026-03-29 - 修复 CORS 问题
- 替换 `dom-to-image` → `html2canvas`
- 配置 `useCORS: true` 和 `allowTaint: true` 解决外部字体 CORS 问题
- 使用 `onclone` 钩子禁用外部字体，避免跨域样式表读取错误
- 配置 `scale: 2` 提高图片清晰度

### 2026-03-29 - 技术栈迁移（已废弃）
- 尝试替换 `html2canvas` → `dom-to-image`（遇到 CORS 问题后回退）

### 2026-03-28 - 初始版本
- 完成基础游戏功能
- 集成 LLM 和 TTS
- 实现语音自动播放
- 添加分享长图功能
- 支持 16 种声音类型
- 移除轮数限制，仅根据好感度判断游戏结束
