import {redirect} from 'next/navigation';
// 侧边栏：保留旧设置地址兼容，个人设置由资产分区承载。
export default function ProfilePage(){redirect('/portfolio/settings');}
