import dotenv from 'dotenv';

console.log('=== Before dotenv.config() ===');
console.log('PORT:', process.env.PORT);
console.log('NODE_ENV:', process.env.NODE_ENV);

dotenv.config();

console.log('\n=== After dotenv.config() ===');
console.log('PORT:', process.env.PORT);
console.log('NODE_ENV:', process.env.NODE_ENV);

console.log('\n=== All environment variables ===');
console.log(Object.keys(process.env).length, 'variables found');

// 特定の環境変数だけ表示
const relevantVars = Object.keys(process.env).filter(key => 
  key.includes('PORT') || 
  key.includes('NODE') || 
  key.includes('DATABASE') ||
  key.includes('DB')
);

console.log('\n=== Relevant variables ===');
relevantVars.forEach(key => {
  console.log(`${key}: ${process.env[key]}`);
});

