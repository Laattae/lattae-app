import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Disclaimer from '@/components/Disclaimer.vue';
import Icon from '@/components/Icon.vue';
const route = useRoute();
const router = useRouter();
const termsLead = '본 약관은 라떼(이하 "라떼")가 제공하는 보유 종목 등락 설명 서비스(이하 "서비스")의 이용과 관련하여 라떼와 이용자 간의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.';
const terms = [
    {
        heading: '제1조 (목적)',
        paragraphs: [
            '이 약관은 라떼가 제공하는 서비스의 이용조건 및 절차, 라떼와 이용자의 권리·의무와 책임사항, 기타 필요한 사항을 규정함을 목적으로 합니다.',
        ],
    },
    {
        heading: '제2조 (정의)',
        items: [
            '"서비스"란 이용자가 직접 입력한 보유 종목의 등락 이유를, 이미 공개된 공시와 뉴스를 바탕으로 짧게 정리해 보여주는 라떼 앱을 말합니다.',
            '"이용자"란 이 약관에 따라 서비스에 접속하여 이용하는 자를 말합니다.',
            '"로그인 수단"이란 서비스가 지원하는 Google 계정과 Firebase 인증을 말합니다.',
            '"종목 연결"이란 이용자가 종목과 비중을 직접 입력해 본인 계정에 저장하는 것을 말합니다. 증권 계좌 연결을 의미하지 않습니다.',
            '"설명"이란 등락의 이유를 공개된 자료의 제목, 발행처, 시각, 링크로 요약한 화면을 말합니다.',
        ],
    },
    {
        heading: '제3조 (약관의 게시와 개정)',
        items: [
            '라떼는 이 약관의 내용을 서비스 안 이용약관 화면에 게시하여 이용자가 쉽게 확인할 수 있도록 합니다.',
            '라떼는 「약관의 규제에 관한 법률」, 「정보통신망 이용촉진 및 정보보호 등에 관한 법률」, 「개인정보 보호법」 등 관련 법령을 위배하지 않는 범위에서 이 약관을 개정할 수 있습니다.',
            '약관을 개정하는 경우 적용일자 및 개정사유를 명시하여 현행 약관과 함께 서비스 화면에 그 적용일자 7일 이전부터 안내합니다. 다만 이용자에게 불리한 변경의 경우 합리적 기간 동안 안내합니다.',
            '이용자가 개정 약관 안내 후 시행일까지 거부 의사를 표시하지 않으면 개정 약관에 동의한 것으로 봅니다. 개정 약관에 동의하지 않는 경우 서비스 이용을 중단할 수 있습니다.',
        ],
    },
    {
        heading: '제4조 (서비스의 내용)',
        paragraphs: [
            '서비스가 제공하는 범위는 연결한 종목과 확인된 자료에 따라 달라질 수 있습니다. 라떼는 종목을 고르거나 행동을 권하지 않습니다. 등락은 행동 지침이 아닙니다.',
            '급변의 이유는 공시·뉴스·시장 흐름으로 추론한 것입니다. 급변 직후에는 그 시점에 가장 가까운 자료로 추론한 “최근접 추론”을 보여 주고, 이 종목을 직접 다룬 공시·기사로 확인되면 “최종 추론”으로 바꿉니다. 추론은 사실의 확정이나 투자 판단의 근거가 아닙니다. 화면에 나오는 시세는 실시간 시세가 아닙니다.',
            '라떼는 운영상·기술상의 필요에 따라 서비스의 전부 또는 일부를 변경할 수 있으며, 중요한 변경은 서비스 화면에서 안내합니다.',
        ],
        items: [
            '이용자가 직접 입력한 종목과 비중의 저장',
            '관심 키워드 표시',
            '등락 이유 요약과 근거(제목, 발행처, 시각, 링크)',
            '숏폼 형태의 설명',
            '알림 설정',
        ],
    },
    {
        heading: '제5조 (서비스 이용)',
        paragraphs: [
            '로그인은 Google 계정을 이용한 Firebase 인증으로 진행합니다. 인증 제공자가 전달한 계정 정보는 로그인과 계정별 서비스 제공에 사용합니다.',
            '종목과 비중은 이용자가 직접 입력합니다. 계좌는 연결하지 않습니다.',
            '로그아웃하면 이 기기의 로그인 상태만 지워집니다. 종목 연결은 이 기기에 남을 수 있습니다.',
        ],
    },
    {
        heading: '제6조 (이용자의 의무)',
        paragraphs: ['이용자는 관련 법령, 이 약관, 서비스 안 안내를 준수하여야 합니다. 이용자는 다음 행위를 하여서는 안 됩니다.'],
        items: [
            '허위 정보 입력 또는 타인의 정보 도용',
            '서비스의 안정적 운영을 방해하는 행위',
            '라떼 또는 제3자의 지식재산권 등 권리를 침해하는 행위',
            '공시·뉴스 본문을 다시 실어 배포하는 행위',
            '서비스의 설명을 투자 권유인 것처럼 알리는 행위',
            '비정상적 접근이나 자동화 수단을 이용한 부정 이용',
        ],
    },
    {
        heading: '제7조 (이용 요금)',
        paragraphs: ['서비스의 일반 이용은 무료입니다. 별도의 유료 상품, 결제, 도입 계약은 제공하지 않습니다.'],
    },
    {
        heading: '제8조 (투자 판단과 거래)',
        paragraphs: [
            '라떼는 증권 거래를 중개하지 않습니다. 계좌는 연결하지 않으며, 주문·결제·환불을 처리하지 않습니다.',
            '화면에 나오는 등락과 설명은 이미 공개된 자료의 요약입니다. 종목을 어떻게 할지는 이용자가 스스로 판단하며, 그 결과는 이용자 본인에게 있습니다.',
            '등락은 행동 지침이 아닙니다. 투자 권유가 아닌 공개 정보 요약입니다.',
        ],
    },
    {
        heading: '제9조 (지식재산권)',
        paragraphs: [
            '서비스 및 관련 소프트웨어, 디자인, 상표, 화면 구성에 대한 권리는 라떼 또는 정당한 권리자에게 귀속됩니다.',
            '공시와 뉴스 본문에 대한 권리는 해당 발행처에 있습니다. 라떼는 제목, 발행처, 시각, 링크만 표시하며 본문을 다시 싣지 않습니다.',
            '이용자는 라떼의 사전 동의 없이 서비스를 복제·배포·상업적으로 이용할 수 없습니다.',
        ],
    },
    {
        heading: '제10조 (서비스의 중단)',
        paragraphs: [
            '라떼는 설비 점검, 장애, 통신 두절 등 상당한 사유가 있는 경우 서비스 제공을 일시 중단할 수 있습니다. 서비스는 이용자의 기기에서 동작하므로, 브라우저나 기기의 문제로도 이용이 어려울 수 있습니다.',
            '라떼는 서비스 중단에 대하여 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.',
        ],
    },
    {
        heading: '제11조 (면책)',
        items: [
            '라떼는 이용자의 귀책사유로 인한 서비스 이용 장애에 대하여 책임을 지지 않습니다.',
            '라떼는 이용자와 제3자 사이에 서비스를 매개로 발생한 분쟁에 대하여 개입할 의무가 없으며, 이로 인한 손해에 대하여 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.',
            '라떼는 무료로 제공되는 서비스 이용과 관련하여 관련 법령에 특별한 규정이 없는 한 책임을 지지 않습니다.',
            '설명의 완전성, 정확성, 최신성을 보장하지 않습니다. 원인이 확인되지 않을 수 있으며, 시세는 실시간 시세가 아닙니다.',
            '라떼는 수익이나 특정 등락을 보장하지 않습니다. 투자 결과에 대한 책임은 이용자에게 있습니다.',
        ],
    },
    {
        heading: '제12조 (개인정보 보호)',
        paragraphs: [
            '라떼는 이용자의 개인정보를 「개인정보 보호법」 등 관련 법령에 따라 보호하며, 개인정보의 처리에 관한 사항은 별도의 개인정보처리방침에 따릅니다. 로그인·포트폴리오와 이용 기록은 서비스 기능에 따라 기기 및 서버에서 처리합니다.',
        ],
    },
    {
        heading: '제13조 (분쟁 해결 및 준거법)',
        paragraphs: [
            '라떼와 이용자 간 분쟁이 발생한 경우 성실히 협의하여 해결하도록 노력합니다.',
            '이 약관은 대한민국 법령에 따라 해석되며, 서비스 이용과 관련하여 소송이 제기되는 경우 민사소송법 등 관련 법령에 따른 관할 법원을 전속 관할로 합니다.',
        ],
    },
    {
        heading: '제14조 (안내)',
        fields: [
            { label: '서비스명', value: '라떼 (Lattae)' },
            { label: '사업자등록', value: '아직 없습니다' },
            { label: '이메일', value: 'lattae.official@gmail.com', href: 'mailto:lattae.official@gmail.com' },
            { label: '적용 범위', value: '라떼 웹 앱' },
            { label: '약관 확인', value: '서비스 안 이용약관 화면' },
            { label: '개인정보 확인', value: '서비스 안 개인정보 처리방침 화면' },
        ],
    },
    {
        heading: 'YouTube 영상 이용',
        paragraphs: ['일부 피드 영상은 YouTube 임베드 플레이어로 제공됩니다. 해당 영상 이용에는 YouTube 이용약관도 적용되며, 원본 영상의 삭제·공개 범위·재생 제한에 따라 앱에서 재생되지 않을 수 있습니다.'],
        fields: [
            { label: 'YouTube 이용약관', value: 'YouTube 이용약관 보기', href: 'https://www.youtube.com/t/terms' },
            { label: 'Google 개인정보처리방침', value: 'Google 개인정보처리방침 보기', href: 'https://policies.google.com/privacy' },
        ],
    },
    {
        heading: '부칙',
        paragraphs: ['이 약관은 2026년 10월 12일 월요일부터 시행합니다.'],
    },
];
const privacyLead = '라떼(이하 "라떼")는 「개인정보 보호법」 등 관련 법령을 준수하며, 이용자의 개인정보를 보호하기 위하여 다음과 같이 개인정보처리방침을 수립·공개합니다. 본 방침은 보유 종목의 등락 이유를 설명하는 라떼 앱(이하 "서비스")에 적용됩니다.';
const privacy = [
    {
        heading: '개인정보 처리자',
        paragraphs: [
            '라떼는 로그인과 계정별 포트폴리오·피드 추천을 제공하기 위해 필요한 정보를 이용자의 기기 및 서비스 서버에서 처리합니다.',
        ],
        fields: [
            { label: '서비스명', value: '라떼 (Lattae)' },
            { label: '사업자등록', value: '아직 없습니다' },
            { label: '이메일', value: 'lattae.official@gmail.com', href: 'mailto:lattae.official@gmail.com' },
            { label: '적용 범위', value: '라떼 웹 앱' },
            { label: '처리 범위', value: '이용자의 기기 및 서비스 서버' },
        ],
    },
    {
        heading: '수집하는 개인정보 항목 및 수집 방법',
        paragraphs: [
            '라떼는 화면을 보여 주는 데 필요한 범위에서만 정보를 기기에 남깁니다. 항목은 이용하는 기능에 따라 달라집니다.',
        ],
        children: [
            {
                heading: '2.1. 로그인',
                paragraphs: [
                    'Google 로그인과 Firebase 인증을 사용합니다. 인증 결과와 제공받은 계정 정보로 본인 계정의 데이터를 조회하고 저장합니다.',
                ],
                items: [
                    '처리 항목: 인증 사용자 식별자 및 제공받은 이름·이메일 등 계정 정보',
                    '저장 항목: 로그인 화면에 “최근 로그인”을 표시하기 위한 마지막 로그인 수단',
                    '인증 상태는 Firebase SDK가 관리하며, 라떼는 Google 계정 비밀번호를 받지 않습니다.',
                ],
            },
            {
                heading: '2.2. 종목 연결과 관심 설정',
                paragraphs: [
                    '이용자가 화면에서 직접 입력하고 저장합니다. 계좌번호, 비밀번호, 증권사 접속 정보는 받지 않습니다. 계좌는 연결하지 않습니다.',
                ],
                items: [
                    '종목코드, 종목명, 비중',
                    '관심 키워드',
                    '알림 받기 여부',
                ],
            },
            {
                heading: '2.3. 추천과 이용 기록',
                paragraphs: [
                    '피드 노출·클릭·라떼 영상의 재생과 시청·좋아요·저장, 추천 실행 및 급변 설명에 대한 평가를 기록합니다. 전송 대기 기록은 기기에 임시 저장하고 인증된 사용자 계정의 서버 DB에 전달합니다.',
                    'YouTube 임베드에서는 콘텐츠 재생과 광고를 확실하게 구분할 수 없어 재생 횟수와 시청 시간을 추정하지 않습니다. 앱의 노출·좋아요·저장·클릭은 별도 기록합니다.',
                ],
            },
        ],
    },
    {
        heading: '개인정보의 수집·이용 목적',
        items: [
            '로그인 상태를 유지하고, 최근에 사용한 로그인 수단을 표시하기 위하여',
            '이용자가 연결한 종목의 등락 이유를 화면에 보여 주기 위하여',
            '관심 키워드와 알림 설정을 유지하기 위하여',
            '관심사에 맞는 영상 피드를 추천하고 추천·설명 품질을 평가하기 위하여',
        ],
        paragraphs: [
            '종목을 추천하거나 행동을 권하는 목적으로 개인정보를 이용하지 않습니다. 등락 설명은 투자 권유가 아닌 공개 정보 요약입니다.',
        ],
    },
    {
        heading: '개인정보의 보유 및 이용 기간',
        paragraphs: [
            '기기의 임시 저장 데이터와 서버에 저장된 계정·이용 기록은 구분됩니다. 브라우저 데이터 삭제만으로 서버 기록이 삭제되지는 않습니다. 서버 기록의 보존·삭제 관련 문의는 아래 운영 이메일로 요청할 수 있습니다.',
        ],
        items: [
            '로그인 상태: 로그아웃하면 이 기기에서 지워집니다.',
            '최근 로그인 수단: 로그아웃 후에도 로그인 화면의 표시를 위해 이 기기에 남을 수 있습니다.',
            '종목, 비중, 관심 키워드, 알림 설정: 이용자가 브라우저 또는 앱의 저장 데이터를 지우기 전까지 이 기기에 남습니다.',
        ],
    },
    {
        heading: '개인정보의 제3자 제공',
        paragraphs: [
            '외부 인증과 YouTube 플레이어를 이용하면 해당 제공자가 자신의 약관과 개인정보처리방침에 따라 정보를 처리할 수 있습니다. YouTube 연결 허용 전에는 앱이 YouTube 플레이어·스크립트·썸네일을 기기에서 불러오지 않습니다. 허용 전에 보이는 썸네일은 라떼 서버가 대신 받아 전달하므로 기기가 Google 서버에 연결되지 않습니다.',
            '법령에 근거가 있거나 수사기관이 법령에 정해진 절차와 방법에 따라 요청하는 경우에는 관련 법령이 정하는 범위에서 처리할 수 있습니다.',
        ],
    },
    {
        heading: '개인정보 처리의 위탁 및 국외 이전',
        paragraphs: [
            '외부 인증과 영상 제공자의 정보 처리는 각 제공자의 개인정보처리방침도 함께 확인해 주세요. YouTube 플레이어를 허용하면 Google 서비스로 접속 정보가 전달될 수 있습니다. 문의는 lattae.official@gmail.com으로 받습니다.',
            '등락 설명에 쓰이는 공시와 뉴스는 이미 공개된 자료의 제목, 발행처, 시각, 링크만 화면에 표시합니다. 이는 이용자의 개인정보가 아니며, 기사나 공시 본문은 다시 싣지 않습니다.',
        ],
    },
    {
        heading: '개인정보의 파기 절차 및 방법',
        paragraphs: ['기기의 저장 데이터 삭제와 서버 기록 삭제는 별도입니다. 서버 기록 관련 요청은 운영 이메일로 문의해 주세요.'],
        items: [
            '로그아웃: 이 기기의 로그인 상태를 삭제합니다. 종목 연결과 최근 로그인 수단은 남을 수 있습니다.',
            '브라우저 또는 앱 데이터 삭제: 로그인 수단, 최근 로그인 수단, 종목, 비중, 관심 키워드, 알림 설정이 함께 삭제됩니다.',
        ],
    },
    {
        heading: '이용자의 권리와 행사 방법',
        paragraphs: [
            '이용자는 자신의 개인정보를 서비스 안에서 직접 열람·정정·삭제할 수 있습니다. 요청은 lattae.official@gmail.com으로도 보낼 수 있습니다.',
            '만 14세 미만 아동의 개인정보를 별도로 수집하지 않습니다. 나이, 생년월일, 법정대리인 정보는 받지 않습니다.',
        ],
        items: [
            '종목 연결 화면에서 종목과 비중을 수정하거나 연결을 해제합니다.',
            '로그아웃으로 로그인 상태를 지웁니다.',
            '브라우저 또는 앱의 저장 데이터를 지우면 기기에 남은 기록이 삭제됩니다.',
        ],
    },
    {
        heading: '개인정보의 안전성 확보 조치',
        items: [
            '로그인 사용자를 인증하고 계정별 데이터 접근을 구분합니다.',
            '전송 대기 이용 기록은 계정별로 구분해 저장합니다.',
            '계정 비밀번호를 받지 않습니다.',
        ],
        paragraphs: [
            '이용자는 기기 잠금과 브라우저의 저장 데이터 관리로 기기에 남은 정보를 보호할 수 있습니다. 인터넷과 기기 환경의 특성상 완벽한 보안을 보장할 수는 없습니다.',
        ],
    },
    {
        heading: '쿠키 및 유사 기술',
        paragraphs: [
            '인증 상태는 Firebase SDK가 관리합니다. 기기에는 임시 입력과 전송 대기 기록, YouTube 연결 허용 여부 등의 설정이 남을 수 있습니다.',
            '브라우저 설정에서 저장 데이터를 삭제할 수 있습니다. 삭제하면 로그인이 풀리고, 연결해 둔 종목이 화면에서 사라질 수 있습니다.',
        ],
    },
    {
        heading: 'YouTube 임베드와 연결 설정',
        paragraphs: [
            '목록의 YouTube 썸네일은 라떼 서버가 대신 받아 보여 주므로, 허용 전에는 기기가 Google 서버에 연결되지 않습니다.',
            'YouTube 영상을 허용하면 플레이어를 제공하기 위해 기기가 Google 서버에 연결되며, IP 주소·브라우저 정보와 재생 관련 정보가 제공자의 정책에 따라 처리될 수 있습니다.',
            '허용 여부만 브라우저 설정으로 저장합니다. 영상 아래의 연결 끄기를 누르거나 브라우저 저장 데이터를 삭제하면 이후 YouTube 플레이어와 썸네일 로드를 중단할 수 있습니다. YouTube에서 이미 처리한 정보는 Google 정책에 따릅니다.',
        ],
        fields: [
            { label: 'Google 개인정보처리방침', value: 'Google 개인정보처리방침 보기', href: 'https://policies.google.com/privacy' },
            { label: 'YouTube 이용약관', value: 'YouTube 이용약관 보기', href: 'https://www.youtube.com/t/terms' },
        ],
    },
    {
        heading: '개인정보 보호책임자 및 권익침해 구제',
        fields: [
            { label: '이메일', value: 'lattae.official@gmail.com', href: 'mailto:lattae.official@gmail.com' },
        ],
        paragraphs: [
            '기기 설정은 서비스 화면과 브라우저 설정에서 관리할 수 있습니다. 계정 및 서버 기록에 대한 열람·정정·삭제 요청은 위 이메일로 문의할 수 있습니다.',
            '개인정보 침해에 대한 신고나 상담이 필요하신 경우 아래 기관에 문의하실 수 있습니다.',
        ],
        items: [
            '개인정보침해신고센터 (privacy.kisa.or.kr / 국번 없이 118)',
            '개인정보분쟁조정위원회 (www.kopico.go.kr / 1833-6972)',
            '대검찰청 (www.spo.go.kr / 국번 없이 1301)',
            '경찰청 사이버수사국 (ecrm.police.go.kr / 국번 없이 182)',
        ],
    },
    {
        heading: '개인정보처리방침의 변경',
        paragraphs: [
            '본 방침은 법령이나 서비스가 바뀌면 수정될 수 있습니다. 중요한 변경은 서비스 안 이 화면에서 안내하며, 변경된 방침은 안내한 시행일부터 적용됩니다.',
        ],
    },
    {
        heading: '시행일',
        paragraphs: ['본 개인정보처리방침은 2026년 10월 12일 월요일부터 시행합니다.'],
    },
];
const isTerms = computed(() => route.name === 'terms');
const title = computed(() => (isTerms.value ? '이용약관' : '개인정보 처리방침'));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
void {};
void {};
const __VLS_dotValueBindings = () => ({
    router: {},
    isTerms: {},
});
const __VLS_template = () => {
    const { router, isTerms } = __VLS_dotValueBindings();
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "view" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (router.value.back());
                // @ts-ignore
                [router,];
            } },
        type: "button",
        ...{ class: "icon-btn" },
        'aria-label': "뒤로",
    });
    /** @type {__VLS_StyleScopedClasses['icon-btn']} */ ;
    const __VLS_0 = Icon;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        name: "back",
    }));
    const __VLS_2 = __VLS_1({
        name: "back",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({});
    (__VLS_unwrap(title, {})[0]);
    if (isTerms.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
            ...{ class: "policy stack" },
        });
        /** @type {__VLS_StyleScopedClasses['policy']} */ ;
        /** @type {__VLS_StyleScopedClasses['stack']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "effective" },
        });
        /** @type {__VLS_StyleScopedClasses['effective']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "lead" },
        });
        /** @type {__VLS_StyleScopedClasses['lead']} */ ;
        (__VLS_unwrap(termsLead, {})[0]);
        const __VLS_5 = __VLS_tryAsConstant((__VLS_unwrap(terms, {})[0]));
        for (const [clause] of __VLS_vFor(__VLS_nonNull(__VLS_5))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                key: (clause.heading),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
            (clause.heading);
            if (clause.fields) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({});
                const __VLS_6 = __VLS_tryAsConstant((clause.fields));
                for (const [field] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (field.label),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
                    (field.label);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
                    if (field.href) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                            href: (field.href),
                        });
                        (field.value);
                    }
                    else {
                        (field.value);
                    }
                    // @ts-ignore
                    [title, isTerms, termsLead, terms,];
                }
            }
            const __VLS_7 = __VLS_tryAsConstant((clause.paragraphs));
            for (const [paragraph] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    key: (paragraph),
                });
                (paragraph);
            }
            if (clause.items) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
                const __VLS_8 = __VLS_tryAsConstant((clause.items));
                for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (item),
                    });
                    (item);
                }
            }
        }
        const __VLS_9 = Disclaimer;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new {}({}));
        const __VLS_11 = __VLS_10({}, ...__VLS_functionalComponentArgsRest(__VLS_10));
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
            ...{ class: "policy stack" },
        });
        /** @type {__VLS_StyleScopedClasses['policy']} */ ;
        /** @type {__VLS_StyleScopedClasses['stack']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "effective" },
        });
        /** @type {__VLS_StyleScopedClasses['effective']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "lead" },
        });
        /** @type {__VLS_StyleScopedClasses['lead']} */ ;
        (__VLS_unwrap(privacyLead, {})[0]);
        const __VLS_14 = __VLS_tryAsConstant((__VLS_unwrap(privacy, {})[0]));
        for (const [clause, index] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                key: (clause.heading),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
            (index + 1);
            (clause.heading);
            if (clause.fields) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({});
                const __VLS_15 = __VLS_tryAsConstant((clause.fields));
                for (const [field] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (field.label),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
                    (field.label);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
                    if (field.href) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                            href: (field.href),
                        });
                        (field.value);
                    }
                    else {
                        (field.value);
                    }
                    // @ts-ignore
                    [privacyLead, privacy,];
                }
            }
            const __VLS_16 = __VLS_tryAsConstant((clause.paragraphs));
            for (const [paragraph] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    key: (paragraph),
                });
                (paragraph);
            }
            if (clause.items) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
                const __VLS_17 = __VLS_tryAsConstant((clause.items));
                for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_17))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (item),
                    });
                    (item);
                }
            }
            const __VLS_18 = __VLS_tryAsConstant((clause.children));
            for (const [child] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    key: (child.heading),
                    ...{ class: "sub" },
                });
                /** @type {__VLS_StyleScopedClasses['sub']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({});
                (child.heading);
                const __VLS_19 = __VLS_tryAsConstant((child.paragraphs));
                for (const [paragraph] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        key: (paragraph),
                    });
                    (paragraph);
                }
                if (child.items) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
                    const __VLS_20 = __VLS_tryAsConstant((child.items));
                    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                            key: (item),
                        });
                        (item);
                    }
                }
            }
        }
        const __VLS_21 = Disclaimer;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new {}({}));
        const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
