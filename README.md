# beanoryx-web

혼자 쓰는 커피 원두·레시피 기록장의 화면. React 19, TypeScript, Vite.
API 서버는 [beanoryx-server](https://github.com/acceptor-gyu/beanoryx-server)에 있고, **전체 실행 방법도 그쪽 README에 있다.**

## 기능

- 원두 재고: 로스터, 산지, 노트, 남은 양. 추출을 기록하면 쓴 만큼 줄어든다.
- 디개싱 캘린더: 로스팅 날짜로 마시기 좋은 기간을 보여 주고, 휴대폰 캘린더용 알림 일정(.ics)을 만든다.
- 레시피: 검색, 방식별 분류, 기존 레시피를 바꿔 새로 저장하는 변형.
- 추출 타이머: 단계별 목표 물 무게와 남은 시간, 소리와 진동 안내.
- 분쇄도 변환: Comandante C40과 1Zpresso 그라인더 사이의 어림값.
- 추출 기록: 별점, 산미·바디 좌표, 메모.
- 가격 비교: 직접 입력한 판매처별 가격을 100g당 가격으로 정렬.

## 개발

Node.js 22가 필요하다. API 서버를 8080에 띄운 뒤 실행한다.

```bash
npm install
npm run dev   # 화면: 5173
npm test
```
