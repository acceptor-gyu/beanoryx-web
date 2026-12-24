# beanoryx-web

혼자 쓰는 커피 원두·레시피 기록장. 내 컴퓨터에서 Docker로 실행하므로 서버 비용이 없다.

## 기능

- 원두 재고: 로스터, 산지, 노트, 남은 양. 추출을 기록하면 쓴 만큼 줄어든다.
- 디개싱 캘린더: 로스팅 날짜로 마시기 좋은 기간을 보여 주고, 휴대폰 캘린더용 알림 일정(.ics)을 만든다.
- 레시피: 검색, 방식별 분류, 기존 레시피를 바꿔 새로 저장하는 변형.
- 추출 타이머: 단계별 목표 물 무게와 남은 시간, 소리와 진동 안내.
- 분쇄도 변환: Comandante C40과 1Zpresso 그라인더 사이의 어림값.
- 추출 기록: 별점, 산미·바디 좌표, 메모.
- 가격 비교: 직접 입력한 판매처별 가격을 100g당 가격으로 정렬.

## 실행

[Docker Desktop](https://docs.docker.com/desktop/)을 설치하고 (개인 용도는 무료) 저장소 폴더에서 실행한다.

```bash
docker compose up -d --build
```

http://localhost:8080 을 연다. 끄려면 `docker compose down`. 데이터는 Docker 볼륨에 남는다.
`docker compose down -v`는 데이터까지 지우므로 주의한다.

### 휴대폰에서 쓰기

로그인 기능이 없으므로 인터넷에 그대로 공개하면 안 된다.

- 어디서나: 컴퓨터와 휴대폰에 [Tailscale](https://tailscale.com/pricing)(개인 요금제 0달러)을 설치하고 컴퓨터에서 `tailscale serve 8080`을 실행하면 내 기기에서만 열리는 HTTPS 주소가 나온다.
- 집 와이파이에서만: `.env` 파일에 `BIND_ADDRESS=0.0.0.0`을 쓰고 다시 실행한 뒤 `http://컴퓨터IP:8080`으로 연다. 같은 와이파이의 다른 사람도 볼 수 있고, 추출 중 화면 꺼짐 방지는 동작하지 않는다.

### 백업과 복원

```bash
docker compose exec -T db pg_dump -U beanoryx --clean --if-exists beanoryx > backup.sql
docker compose exec -T db psql -U beanoryx beanoryx < backup.sql
```

## 개발

Kotlin 2.4, Spring Boot 4, PostgreSQL 18, React 19, TypeScript. Java 21과 Node.js 22가 필요하다.

```bash
docker run -d --name beanoryx-dev-db -p 127.0.0.1:5432:5432 -e POSTGRES_USER=beanoryx -e POSTGRES_PASSWORD=beanoryx postgres:18-alpine
cd backend && ./gradlew bootRun       # API: 8080
cd frontend && npm install && npm run dev   # 화면: 5173

cd backend && ./gradlew test          # Docker가 켜져 있어야 한다
cd frontend && npm test
```
