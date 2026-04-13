import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '吵架模拟器',
    template: '%s - 吵架模拟器',
  },
  description:
    '吵架模拟器 - 通过与AI扮演的生气对象对话，提升情商和沟通技巧。',
  keywords: [
    '吵架模拟器',
    '情商训练',
    '沟通技巧',
    'AI对话',
    '情感指导',
    '恋爱技巧',
    '聊天模拟',
  ],
  authors: [{ name: '吵架对拟器 Team' }],
  generator: '吵架模拟器',
  // icons: {
  //   icon: '',
  // },
  openGraph: {
    title: '吵架模拟器',
    description:
      '通过与AI扮演的生气对象对话，提升情商和沟通技巧。',
    url: `https://${process.env.COZE_PROJECT_DOMAIN_DEFAULT}`,
    siteName: '吵架模拟器',
    locale: 'zh_CN',
    type: 'website',
    // images: [
    //   {
    //     url: '',
    //     width: 1200,
    //     height: 630,
    //     alt: '扣子编程 - 你的 AI 工程师',
    //   },
    // ],
  },
  // twitter: {
  //   card: 'summary_large_image',
  //   title: 'Coze Code | Your AI Engineer is Here',
  //   description:
  //     'Build and deploy full-stack applications through AI conversation. No env setup, just flow.',
  //   // images: [''],
  // },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="zh-CN">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        {children}
      </body>
    </html>
  );
}
