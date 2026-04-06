import Link from 'next/link'

export default function QuickCreateCard() {
  const createOptions = [
{
      id: 'template',
      name: '模板创作',
      description: '选择模板一键生成',
      href: '/dashboard/create/template',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z" />
        </svg>
      ),
      color: 'from-purple-500 to-purple-400',
    },
    {
      id: 'upload',
      name: '上传素材',
      description: '上传图片视频进行剪辑',
      href: '/dashboard/create/upload',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      ),
      color: 'from-indigo-500 to-indigo-400',
    },
    {
      id: 'ai-avatar',
      name: 'AI数字人',
      description: '虚拟人视频制作',
      href: '/dashboard/create/ai-avatar',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      color: 'from-pink-500 to-pink-400',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {createOptions.map((option) => (
        <Link
          key={option.id}
          href={option.href}
          className="group relative bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden block"
        >
          {/* Gradient Background on Hover */}
          <div className={`absolute inset-0 bg-gradient-to-br ${option.color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
          
          {/* Content */}
          <div className="relative p-6">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 text-teal-500 group-hover:text-white transition-colors duration-300">
                {option.icon}
              </div>
              <h3 className="text-lg font-bold font-red-hat-display text-gray-900 dark:text-gray-100 group-hover:text-white mb-2 transition-colors duration-300">
                {option.name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-white/90 transition-colors duration-300">
                {option.description}
              </p>
            </div>

            {/* Arrow Icon */}
            <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}

