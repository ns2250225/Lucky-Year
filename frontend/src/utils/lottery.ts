import type { User } from '../types';

// 使用 Web Crypto API 确保真随机
export const getRandomInt = (min: number, max: number): number => {
  const range = max - min;
  const array = new Uint32Array(1);
  window.crypto.getRandomValues(array);
  return min + (array[0]! % range);
};

export const drawLottery = (
  pool: User[], 
  count: number
): User[] => {
  const winners: User[] = [];
  // 深拷贝防止污染原数组
  const tempPool = [...pool];

  for (let i = 0; i < count; i++) {
    if (tempPool.length === 0) break;
    const index = getRandomInt(0, tempPool.length);
    const winner = tempPool[index];
    if (winner) {
      winners.push(winner);
      tempPool.splice(index, 1); // 移除已中奖者，防止单轮重复
    }
  }

  return winners;
};
