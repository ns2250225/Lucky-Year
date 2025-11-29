import * as XLSX from 'xlsx';
import type { User } from '../types';

export const parseUserExcel = (file: File): Promise<User[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' }); // Changed from 'binary' to 'array' for better compatibility
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) throw new Error('No sheets found');
        const worksheet = workbook.Sheets[firstSheetName];
        if (!worksheet) throw new Error('Sheet not found');
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

        // Basic validation to ensure required columns exist
        if (jsonData.length > 0) {
            const firstRow = jsonData[0];
            const hasId = '工号' in firstRow || 'ID' in firstRow;
            const hasName = '姓名' in firstRow || 'Name' in firstRow;
            
            if (!hasId && !hasName) {
                throw new Error('Invalid format: Missing "工号/ID" or "姓名/Name" columns');
            }
        }

        const users: User[] = jsonData.map((row) => ({
          id: String(row['工号'] || row['ID'] || Math.random().toString(36).substr(2, 9)),
          name: String(row['姓名'] || row['Name'] || 'Unknown'),
          dept: String(row['部门'] || row['Dept'] || 'General'),
          status: 'pool'
        }));
        
        resolve(users);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file); // Changed from readAsBinaryString to readAsArrayBuffer
  });
};

export const exportTemplate = () => {
  const data = [];
  for (let i = 1; i <= 50; i++) {
    data.push({
      '工号': `A${1000 + i}`,
      '姓名': `员工${i}`,
      '部门': i % 3 === 0 ? '研发部' : (i % 3 === 1 ? '市场部' : '运营部')
    });
  }
  
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "名单模版");
  XLSX.writeFile(workbook, "抽奖名单模版.xlsx");
};

export const exportWinnersToExcel = (winners: any[]) => {
  // winners structure: { id, name, dept, awardName }
  const worksheet = XLSX.utils.json_to_sheet(winners);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "中奖名单");
  XLSX.writeFile(workbook, "中奖名单.xlsx");
};
