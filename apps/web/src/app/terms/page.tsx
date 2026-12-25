import Link from 'next/link';
import { Contact, LegalDoc } from '@/components/LegalDoc';

export const metadata = { title: '이용약관' };

export default function TermsPage() {
  return (
    <LegalDoc title="이용약관">
      <h2>1. 목적</h2>
      <p>이 약관은 SFE(이하 &ldquo;서비스&rdquo;)를 이용하는 데 필요한 서비스와 이용자의 권리·의무를 정합니다.</p>

      <h2>2. 회원가입</h2>
      <ul>
        <li>구글 계정으로 로그인하면 회원이 되며, 이 약관과 개인정보처리방침에 동의한 것으로 봅니다.</li>
        <li>만 14세 이상만 가입할 수 있습니다.</li>
        <li>다른 사람의 계정을 쓰거나 운영진·특정인을 사칭하면 안 됩니다.</li>
      </ul>

      <h2>3. 서비스 제공</h2>
      <ul>
        <li>서비스는 무료로 제공됩니다.</li>
        <li>운영상·기술상 필요하면 서비스 내용을 바꾸거나 일시 중단할 수 있으며, 가능한 한 미리 알립니다.</li>
      </ul>

      <h2>4. 금지 행위</h2>
      <ul>
        <li>법령 위반, 범죄를 조장하는 내용</li>
        <li>욕설, 혐오·차별, 괴롭힘, 다른 사람의 명예를 훼손하는 내용</li>
        <li>다른 사람의 개인정보를 동의 없이 올리는 행위</li>
        <li>다른 사람의 저작권 등 권리를 침해하는 내용</li>
        <li>광고·홍보·도배 등 스팸</li>
        <li>서비스를 공격하거나 정상 운영을 방해하는 행위</li>
      </ul>

      <h2>5. 게시물</h2>
      <ul>
        <li>게시물의 저작권은 작성자에게 있습니다.</li>
        <li>작성자는 서비스가 게시물을 서비스 안에서 보여주고 운영하는 데 필요한 범위에서 쓰는 것을 허락합니다.</li>
        <li>4번을 어긴 게시물은 운영진이 숨기거나 삭제할 수 있습니다.</li>
      </ul>

      <h2>6. 트렌드 영상</h2>
      <ul>
        <li>트렌드 탭의 영상은 YouTube API 서비스로 가져온 YouTube 콘텐츠이며, 영상의 권리는 각 제작자와 YouTube에 있습니다.</li>
        <li>
          트렌드 영상을 보는 것은{' '}
          <a className="text-ink underline underline-offset-2" href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">
            YouTube 서비스 약관
          </a>
          에 동의하는 것으로 봅니다.
        </li>
        <li>부적절한 영상은 운영진이 숨길 수 있습니다.</li>
      </ul>

      <h2>7. 이용 제한</h2>
      <p>이 약관을 어기면 경고, 글쓰기 제한, 회원 자격 정지 등의 조치를 할 수 있습니다.</p>

      <h2>8. 탈퇴</h2>
      <p>
        언제든지 탈퇴할 수 있습니다. 아래 연락처로 요청하면 지체 없이 처리하며, 개인정보는{' '}
        <Link href="/privacy" className="text-ink underline underline-offset-2">
          개인정보처리방침
        </Link>
        에 따라 파기합니다.
      </p>

      <h2>9. 책임의 한계</h2>
      <ul>
        <li>이용자들이 올린 글과 정보는 참고용이며, 서비스는 그 정확성을 보증하지 않습니다.</li>
        <li>천재지변, 클라우드 업체 장애 등 서비스가 통제할 수 없는 사유로 생긴 손해는 책임지지 않습니다.</li>
      </ul>

      <h2>10. 준거법</h2>
      <p>이 약관은 대한민국 법을 따릅니다.</p>

      <h2>11. 문의</h2>
      <p>
        SFE 운영팀 · <Contact />
      </p>
      <p className="mt-4">약관이 바뀌면 시행 7일 전부터 서비스 화면에 알립니다.</p>
    </LegalDoc>
  );
}
