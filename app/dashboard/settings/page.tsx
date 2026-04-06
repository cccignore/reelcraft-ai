'use client'

import { useState, useEffect } from 'react'

export default function SettingsPage() {
  const [configStatus, setConfigStatus] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkConfig()
  }, [])

  const checkConfig = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/test-config')
      const data = await response.json()
      setConfigStatus(data)
    } catch (error) {
      console.error('Failed to check config:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Page Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold font-red-hat-display text-gray-900 dark:text-gray-100 mb-2">
                系统设置与配置检查
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                检查系统配置状态，排查可能的问题
              </p>
            </div>

            {/* Config Status Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 mb-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold font-red-hat-display text-gray-900 dark:text-gray-100">
                  配置状态检查
                </h2>
                <button
                  onClick={checkConfig}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-400 transition-colors text-sm font-medium"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  重新检查
                </button>
              </div>

              {loading ? (
                <div className="text-center py-12">
                  <div className="inline-block w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">检查中...</p>
                </div>
              ) : configStatus ? (
                <div>
                  {/* Overall Status */}
                  <div className={`p-4 rounded-lg mb-6 ${
                    configStatus.success 
                      ? 'bg-green-50 dark:bg-green-900/20 border-2 border-green-500' 
                      : 'bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-500'
                  }`}>
                    <div className="flex items-center">
                      <span className="mr-3 flex-shrink-0" aria-hidden>
                        {configStatus.success ? (
                          <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg className="w-8 h-8 text-yellow-600 dark:text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        )}
                      </span>
                      <div>
                        <p className={`font-bold ${
                          configStatus.success ? 'text-green-700 dark:text-green-300' : 'text-yellow-700 dark:text-yellow-300'
                        }`}>
                          {configStatus.message}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          检查时间: {new Date(configStatus.timestamp).toLocaleString('zh-CN')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Detailed Results */}
                  <div className="space-y-3 mb-6">
                    {configStatus.results?.map((result: any, index: number) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="flex items-center mb-1">
                            <span className="text-lg mr-2">{result.status}</span>
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {result.name}
                            </span>
                          </div>
                          {result.value && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 font-mono">
                              {result.value}
                            </p>
                          )}
                          {result.hint && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-start gap-1.5">
                              <svg className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                                <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.476.859h4.002z" />
                              </svg>
                              {result.hint}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Next Steps */}
                  {configStatus.nextSteps && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg p-4">
                      <h3 className="font-bold text-blue-700 dark:text-blue-300 mb-3 flex items-center gap-2">
                        <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                        下一步操作：
                      </h3>
                      <ul className="space-y-2">
                        {configStatus.nextSteps.map((step: string, index: number) => (
                          <li key={index} className="text-sm text-blue-600 dark:text-blue-400">
                            {step}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  点击"重新检查"按钮开始检查
                </div>
              )}
            </div>

            {/* Help Card */}
            <div className="bg-gradient-to-br from-teal-500 to-teal-400 text-white rounded-xl p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <svg className="w-6 h-6 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden>
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                需要帮助？
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <span className="shrink-0 mt-0.5" aria-hidden>
                    <svg className="w-5 h-5 opacity-90" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
                    </svg>
                  </span>
                  <div>
                    <p className="font-medium mb-1">查看完整配置指南</p>
                    <p className="opacity-90">阅读 SETUP.md 了解详细配置步骤</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="shrink-0 mt-0.5" aria-hidden>
                    <svg className="w-5 h-5 opacity-90" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                    </svg>
                  </span>
                  <div>
                    <p className="font-medium mb-1">故障排查文档</p>
                    <p className="opacity-90">阅读 docs/TROUBLESHOOTING.md 解决常见问题</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="shrink-0 mt-0.5" aria-hidden>
                    <svg className="w-5 h-5 opacity-90" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                  <div>
                    <p className="font-medium mb-1">获取 API Key</p>
                    <a 
                      href="https://aistudio.google.com/apikey" 
                      target="_blank"
                      className="opacity-90 underline hover:opacity-100"
                    >
                      访问 Google AI Studio →
                    </a>
                  </div>
                </div>
              </div>
            </div>
    </div>
  )
}

