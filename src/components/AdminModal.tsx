import { useState, type FormEvent } from 'react';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { Lock, LogOut, ShieldCheck, X } from 'lucide-react';
import { auth } from '../firebase';
import { unlockTeacherPrivateKey } from '../lib/teacherCrypto';
import { verifyTeacherPasscode } from '../services/musicService';

interface AdminModalProps {
  isOpen: boolean;
  isTeacherMode: boolean;
  hasPrivateKey: boolean;
  onClose: () => void;
  onUnlockWithPasscode: (passcode: string, privateKey: CryptoKey) => void;
  onUnlockWithGoogle: () => void;
  onExitTeacherMode: () => void;
}

export function AdminModal({
  isOpen,
  isTeacherMode,
  hasPrivateKey,
  onClose,
  onUnlockWithPasscode,
  onUnlockWithGoogle,
  onExitTeacherMode,
}: AdminModalProps) {
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function handlePasscodeSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const trimmed = passcode.trim();
      const [ok, privateKey] = await Promise.all([
        verifyTeacherPasscode(trimmed),
        unlockTeacherPrivateKey(trimmed),
      ]);
      if (!ok || !privateKey) {
        setErrorMsg('관리자 비밀번호가 일치하지 않습니다.');
        return;
      }
      onUnlockWithPasscode(trimmed, privateKey);
      setPasscode('');
      onClose();
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    if (!auth) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      if (result.user.email === 'yesora81@gmail.com' && result.user.emailVerified) {
        onUnlockWithGoogle();
        onClose();
      } else {
        await signOut(auth);
        setErrorMsg('등록된 교사 관리자 계정이 아닙니다. 비밀번호 인증을 이용해 주세요.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google 로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    if (auth?.currentUser) {
      await signOut(auth);
    }
    onExitTeacherMode();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-pink-400/35 bg-[#0E1322] shadow-[0_0_36px_-10px_rgba(236,72,153,0.35)] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-pink-400" />
            <h2 id="admin-modal-title" className="font-display text-lg font-bold text-white">
              교사 관리 모드
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isTeacherMode && hasPrivateKey ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-pink-400/30 bg-pink-500/10 p-4 text-sm text-pink-100 leading-relaxed">
                현재 <strong>교사 관리 모드</strong>가 활성화되어 있습니다. 부적절한 곡·댓글
                삭제는 물론, <strong>TOP 3 시상용 학번/이름</strong>을 차트와 카드에서 바로
                확인할 수 있습니다.
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-rose-500 text-white hover:bg-rose-400 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>관리 모드 종료</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isTeacherMode
                  ? 'Google 교사 인증이 완료되었습니다. 암호화된 학생 학번/이름을 열람하려면 관리자 비밀번호를 한 번 더 입력해 주세요.'
                  : '부적절한 게시물 삭제 및 TOP 3 수상자의 학번/이름을 확인하려면 교사 관리자 비밀번호를 입력해 주세요.'}
              </p>

              <form onSubmit={handlePasscodeSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    관리자 비밀번호
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="관리자 비밀번호 입력"
                      autoFocus
                      className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm bg-[#070912] border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    초기 기본값은 코드 및 README.md에 안내되어 있습니다.
                  </p>
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !passcode.trim()}
                  className="w-full py-2.5 rounded-lg text-sm font-semibold bg-pink-500 text-white hover:bg-pink-400 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? '복호화 키 확인 중...' : '관리자 열람 & 관리 모드 활성화'}
                </button>
              </form>

              {!isTeacherMode && auth && (
                <div className="pt-4 border-t border-white/10">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleLogin}
                    className="w-full py-2 rounded-lg text-xs font-medium border border-white/15 text-slate-300 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    등록된 교사 Google 계정으로 인증
                  </button>
                </div>
              )}

              {isTeacherMode && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-xs text-rose-400 hover:text-rose-300 underline cursor-pointer"
                  >
                    관리 모드 종료
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
