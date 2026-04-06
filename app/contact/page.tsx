export const metadata = {
  title: '联系我们 - 用图说',
  description: '与用图说团队取得联系，获取商务合作、技术支持等服务。',
}

import PageIllustration from '@/components/page-illustration'

export default function Contact() {
  return (
    <>
      <div className="relative max-w-6xl mx-auto h-0 pointer-events-none -z-1" aria-hidden="true">
        <PageIllustration />
      </div>

      <section className="relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          <div className="pt-32 pb-12 md:pt-40 md:pb-20">

            {/* Page header */}
            <div className="max-w-3xl mx-auto text-center pb-12 md:pb-16">
              <h1 className="h1 font-red-hat-display mb-4">联系我们</h1>
              <p className="text-xl text-gray-600 dark:text-gray-400">无论是商务合作、使用问题还是功能建议，我们都很乐意听到你的声音。</p>
            </div>

            {/* Contact cards */}
            <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6">

              {/* Business */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-teal-100 dark:bg-teal-900/30">
                    <svg className="w-6 h-6 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">商务合作</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">代理合作、定制开发、企业授权等商务事宜</p>
                <a
                  href="mailto:business@yongtu.ai"
                  className="text-teal-500 hover:underline font-medium text-sm"
                >
                  business@yongtu.ai
                </a>
              </div>

              {/* Support */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900/30">
                    <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">技术支持</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">使用问题、功能反馈、Bug 上报</p>
                <a
                  href="mailto:support@yongtu.ai"
                  className="text-purple-500 hover:underline font-medium text-sm"
                >
                  support@yongtu.ai
                </a>
              </div>

            </div>

            {/* WeChat */}
            <div className="max-w-sm mx-auto mt-10 text-center">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-md">
                <div className="flex justify-center mb-3">
                  <svg className="w-8 h-8 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 01.213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 00.167-.054l1.903-1.114a.864.864 0 01.717-.098 10.16 10.16 0 002.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 01-1.162 1.178A1.17 1.17 0 014.623 7.17c0-.651.52-1.18 1.162-1.18zm4.912 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 01-1.162 1.178 1.17 1.17 0 01-1.162-1.178c0-.651.52-1.18 1.162-1.18zm4.505 3.328c-2.31 0-4.177 1.49-4.177 3.328 0 1.838 1.867 3.328 4.177 3.328.428 0 .85-.058 1.244-.161a.61.61 0 01.499.072l1.367.8a.24.24 0 00.121.038c.118 0 .209-.094.209-.211 0-.052-.019-.101-.033-.151l-.291-1.101a.423.423 0 01.152-.477C18.078 14.441 19 13.24 19 11.876c0-1.841-1.867-3.557-4.177-3.557h-.621zm-1.547 1.543c.46 0 .832.378.832.845a.84.84 0 01-.832.845.84.84 0 01-.832-.845c0-.467.372-.845.832-.845zm3.093 0c.46 0 .832.378.832.845a.84.84 0 01-.832.845.84.84 0 01-.832-.845c0-.467.372-.845.832-.845z"/>
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">微信公众号</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">关注我们获取最新功能更新与使用技巧</p>
                <div className="inline-block px-4 py-1.5 bg-green-50 dark:bg-green-900/20 rounded-full text-green-600 dark:text-green-400 font-medium text-sm">
                  搜索「用图说」
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>
    </>
  )
}
