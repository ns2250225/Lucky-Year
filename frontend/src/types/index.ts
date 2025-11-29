export interface User {
  id: string;      // 唯一标识
  name: string;    // 姓名
  dept: string;    // 部门
  avatar?: string; // 头像URL (optional)
  status: 'pool' | 'winner' | 'exclude'; // 当前状态
}

export interface Award {
  id: string;
  name: string;       // 奖项名 (e.g. 一等奖)
  image?: string;      // 奖品图
  count: number;      // 总名额
  onceCount: number;  // 每次抽取个数
  winners: string[];  // 中奖者ID列表
}

export interface GlobalConfig {
  title: string;          // 活动标题
  allowRepeat: boolean;   // 允许重复中奖
  musicVolume: number;    // 音量
  theme: 'red' | 'blue' | 'dark' | 'light';  // 主题
}
