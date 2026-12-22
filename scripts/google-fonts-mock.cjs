// 仅用于离线/沙箱环境构建：next/font 的 Google Fonts 拉取被网络策略拦截时，
// 通过 NEXT_FONT_GOOGLE_MOCKED_RESPONSES 指向本文件提供占位 CSS。
// 正常联网环境无需此文件（不设置环境变量即走真实 Google Fonts）。
// 用法：NEXT_FONT_GOOGLE_MOCKED_RESPONSES=$PWD/scripts/google-fonts-mock.cjs npm run build
module.exports = {
  'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap': `/* latin */
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/inter/v13/offline-mock.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
`,
};
