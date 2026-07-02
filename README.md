# 당근 소식 관리 대시보드 (Next.js + Supabase)

직원들이 소식을 등록/예약하면, 사무실 PC 워커가 시각 맞춰 발송.

## 배포 (goat-app 때와 동일)
1. 이 폴더를 GitHub 레포로 push
2. Vercel 에서 import
3. Vercel > Settings > Environment Variables 에 .env.local.example 항목 입력:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY  (publishable/anon 공개키)
   - SUPABASE_SERVICE_KEY           (secret/service_role 비밀키)
   - DASHBOARD_PASSWORD             (직원 공용 비번)
4. Deploy

## 로컬 실행
```
npm install
copy .env.local.example .env.local   # 값 채우기
npm run dev
```

## 사용
- 공용 비번으로 로그인
- 비즈프로필 선택 → "한 건 등록" 또는 "하루치 여러 건"
- 제목/본문/시각/사진/쿠폰 입력 → 등록 → posts 에 pending 으로 저장
- 워커가 시각 되면 발송, 상태가 완료/실패로 바뀜 (목록에서 확인)

## 사진 / 쿠폰
- 사진: 업로드하면 Supabase post-images 버킷에 저장, 워커가 받아서 첨부
- 쿠폰: 당근에 미리 만든 쿠폰 '이름'을 입력 (워커가 목록에서 찾아 첨부)

## 하루 5건
등록 시 프로필+날짜별 5건 초과면 막음 (당근 제약).
