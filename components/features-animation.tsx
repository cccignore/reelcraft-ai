export default function FeaturesAnimation() {  
  return (
    <section>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="py-12 md:py-20 border-t border-gray-200 dark:border-gray-800">

          {/* Section header */}
          <div className="max-w-3xl mx-auto text-center pb-12 md:pb-16">
            <h1 className="h2 font-red-hat-display mb-4">全链路 AI 创作生态</h1>
            <p className="text-xl text-gray-600 dark:text-gray-400">从选题、文案、配图到配音特效，用图说将创作全流程整合为一套流畅的 AI 工作台。</p>
          </div>

          {/* Custom animation */}
          <div className="max-w-3xl mx-auto">
            <div className="relative flex justify-center items-center overflow-hidden">

              {/* Big circle behind: light layout */}
              <svg className="dark:hidden" width="432" height="432" viewBox="0 0 432 432" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <radialGradient cx="50%" cy="50%" fx="50%" fy="50%" r="48.919%" id="prefix__a">
                    <stop stopColor="#B2F5EA" stopOpacity=".64" offset="0%" />
                    <stop stopColor="#B2F5EA" stopOpacity="0" offset="100%" />
                  </radialGradient>
                </defs>
                <g fill="none" fillRule="evenodd">
                  <circle fill="url(#prefix__a)" cx="216" cy="216" r="216" />
                  <g transform="translate(22 22)" stroke="#1D1D20">
                    <circle strokeOpacity=".04" cx="194" cy="194" r="193.5" />
                    <circle strokeOpacity=".08" strokeWidth="2" cx="194" cy="194" r="153" />
                    <circle strokeOpacity=".16" strokeWidth="2.5" cx="194" cy="194" r="112.75" />
                  </g>
                </g>
              </svg>

              {/* Big circle behind: dark layout */}
              <svg className="hidden dark:block" width="432" height="432" viewBox="0 0 432 432" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <radialGradient cx="50%" cy="50%" fx="50%" fy="50%" r="50%" id="circleill_a">
                    <stop stopColor="#1D1D21" stopOpacity="0" offset="0%" />
                    <stop stopColor="#2E2E33" stopOpacity=".32" offset="100%" />
                  </radialGradient>
                </defs>
                <circle cx="216" cy="216" r="216" fill="url(#circleill_a)" fillRule="evenodd" />
              </svg>

              {/* Moving tags */}
              <div className="absolute inset-0">
                <div className="absolute font-medium px-4 py-2 text-white dark:text-indigo-500 bg-linear-to-tr from-indigo-500 to-indigo-400 dark:bg-from-indigo-500/25 dark:to-indigo-500/25 rounded-full inline-flex items-center justify-center tags-animation mt-28">AI 配音</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-teal-500 bg-linear-to-tr from-teal-500 to-teal-400 dark:bg-from-teal-500/25 dark:to-teal-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-1 mt-72">关键帧编排</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-pink-500 bg-linear-to-tr from-pink-500 to-pink-400 dark:bg-from-pink-500/25 dark:to-pink-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-2 mt-40">AI 配图</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-indigo-500 bg-linear-to-tr from-indigo-500 to-indigo-400 dark:bg-from-indigo-500/25 dark:to-indigo-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-3 mt-80 top-4">场景规划</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-indigo-500 bg-linear-to-tr from-indigo-500 to-indigo-400 dark:bg-from-indigo-500/25 dark:to-indigo-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-4 mt-56">文案生成</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-pink-500 bg-linear-to-tr from-pink-500 to-pink-400 dark:bg-from-pink-500/25 dark:to-pink-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-4">特效过渡</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-teal-500 bg-linear-to-tr from-teal-500 to-teal-400 dark:bg-from-teal-500/25 dark:to-teal-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-5 mt-14">模板市场</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-purple-500 bg-linear-to-tr from-purple-500 to-purple-400 dark:bg-from-purple-500/25 dark:to-purple-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-5 mt-80 top-4">快速上手</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-indigo-500 bg-linear-to-tr from-indigo-500 to-indigo-400 dark:bg-from-indigo-500/25 dark:to-indigo-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-6 mt-40">视频模板</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-indigo-500 bg-linear-to-tr from-indigo-500 to-indigo-400 dark:bg-from-indigo-500/25 dark:to-indigo-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-7">字幕系统</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-pink-500 bg-linear-to-tr from-pink-500 to-pink-400 dark:bg-from-pink-500/25 dark:to-pink-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-7 mt-72">视频导出</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-purple-500 bg-linear-to-tr from-purple-500 to-purple-400 dark:bg-from-purple-500/25 dark:to-purple-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-8 mt-28">智能剪辑</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-teal-500 bg-linear-to-tr from-teal-500 to-teal-400 dark:bg-from-teal-500/25 dark:to-teal-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-9 mt-80 top-4">配乐选择</div>
                <div className="absolute font-medium px-4 py-2 text-white dark:text-teal-500 bg-linear-to-tr from-teal-500 to-teal-400 dark:bg-from-teal-500/25 dark:to-teal-500/25 rounded-full inline-flex items-center justify-center tags-animation tags-10 mt-56">创作 Agent</div>
              </div>

              {/* Inner cricle */}
              <svg className="absolute rounded-full shadow-xl" width="148" height="148" viewBox="0 0 148 148" xmlns="http://www.w3.org/2000/svg">
                <circle cx="74" cy="74" r="74" fill="#2E2E33" fillRule="evenodd" />
              </svg>
              {/* Logo */}
              <svg className="absolute w-12 h-12 animate-spin" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient x1="26%" y1="100%" x2="100%" y2="100%" id="logo_a">
                    <stop stopColor="#8B53FF" offset="0%" />
                    <stop stopColor="#B18CFF" offset="100%" />
                  </linearGradient>
                  <linearGradient x1="26%" y1="100%" x2="100%" y2="100%" id="logo_b">
                    <stop stopColor="#8B53FF" offset="0%" />
                    <stop stopColor="#8B53FF" stopOpacity="0" offset="100%" />
                  </linearGradient>
                </defs>
                <path d="M32 16h-8a8 8 0 10-16 0H0C0 7.163 7.163 0 16 0s16 7.163 16 16z" fill="url(#logo_a)" />
                <path d="M32 16c0 8.837-7.163 16-16 16S0 24.837 0 16h8a8 8 0 1016 0h8z" fill="url(#logo_b)" />
              </svg>
              {/* Side gradients */}
              <div className="absolute top-0 bottom-0 left-0 w-20 bg-linear-to-r from-white dark:from-gray-900" aria-hidden="true"></div>
              <div className="absolute top-0 bottom-0 right-0 w-20 bg-linear-to-l from-white dark:from-gray-900" aria-hidden="true"></div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}