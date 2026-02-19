import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-slate-900 to-slate-950 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl shadow-sm flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
              </div>
              <span className="text-xl font-extrabold">나눔터</span>
            </div>
            <p className="text-slate-400 mb-6 text-sm leading-relaxed">건설 폐자재를 통한 지속가능한 순환경제 플랫폼</p>
            <div className="flex space-x-4">
              <a href="#" className="text-slate-500 hover:text-emerald-400 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>
                </svg>
              </a>
              <a href="#" className="text-slate-500 hover:text-emerald-400 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z"/>
                </svg>
              </a>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold mb-5 text-white/90 text-sm uppercase tracking-wider">서비스</h4>
            <ul className="space-y-3 text-slate-400 text-sm">
              <li><Link href="/" className="hover:text-emerald-400 transition-colors">폐자재 찾기</Link></li>
              <li><Link href="/upload" className="hover:text-emerald-400 transition-colors">나눔하기</Link></li>
              <li><Link href="/shop" className="hover:text-emerald-400 transition-colors">포인트샵</Link></li>
              <li><Link href="/dashboard" className="hover:text-emerald-400 transition-colors">대시보드</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-5 text-white/90 text-sm uppercase tracking-wider">지원</h4>
            <ul className="space-y-3 text-slate-400 text-sm">
              <li><a href="#" className="hover:text-emerald-400 transition-colors">고객센터</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition-colors">사용법 가이드</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition-colors">자주 묻는 질문</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition-colors">신고하기</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-5 text-white/90 text-sm uppercase tracking-wider">회사 정보</h4>
            <ul className="space-y-3 text-slate-400 text-sm">
              <li><a href="#" className="hover:text-emerald-400 transition-colors">회사소개</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition-colors">개인정보처리방침</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition-colors">이용약관</a></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-slate-800/60 mt-12 pt-8 text-center text-slate-500 text-sm">
          <p>&copy; 2025 나눔터. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
