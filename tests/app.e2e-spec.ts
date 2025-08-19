import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';

describe('FPS Stats API (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    dataSource = moduleFixture.get<DataSource>(DataSource);

    await app.init();
  });

  afterAll(async () => {
    if (dataSource) {
      await dataSource.destroy();
    }
    if (app) {
      await app.close();
    }
  });

  describe('/logs (POST)', () => {
    it('should process log text successfully', () => {
      const logContent = `
        23/04/2019 15:34:22 - New match 11348965 has started
        23/04/2019 15:36:04 - Roman killed Nick using M16
        23/04/2019 15:36:33 - <WORLD> killed Nick by DROWN
        23/04/2019 15:39:22 - Match 11348965 has ended
      `.trim();

      return request(app.getHttpServer())
        .post('/logs/process-text')
        .send({ content: logContent })
        .expect(201)
        .expect(res => {
          expect(res.body.success).toBe(true);
          expect(res.body.message).toBe('Log processed successfully');
          expect(res.body.data.matchesProcessed).toBe(1);
          expect(res.body.data.eventsProcessed).toBe(4);
        });
    });

    it('should handle empty log content', () => {
      return request(app.getHttpServer())
        .post('/logs/process-text')
        .send({ content: '' })
        .expect(400);
    });

    it('should upload log file successfully', () => {
      const logContent = `
        23/04/2019 15:34:22 - New match 11348966 has started
        23/04/2019 15:36:04 - Alice killed Bob using AK47
        23/04/2019 15:39:22 - Match 11348966 has ended
      `.trim();

      return request(app.getHttpServer())
        .post('/logs/upload')
        .attach('file', Buffer.from(logContent), 'test-log.txt')
        .expect(201)
        .expect(res => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.filename).toBe('test-log.txt');
          expect(res.body.data.matchesProcessed).toBe(1);
        });
    });

    it('should reject upload without file', () => {
      return request(app.getHttpServer())
        .post('/logs/upload')
        .expect(400)
        .expect(res => {
          expect(res.body.message).toBe('File is required');
        });
    });
  });

  describe('/ranking (GET)', () => {
    beforeEach(async () => {
      const logContent = `
        23/04/2019 15:34:22 - New match 11348967 has started
        23/04/2019 15:36:04 - TestPlayer1 killed TestPlayer2 using M16
        23/04/2019 15:36:10 - TestPlayer1 killed TestPlayer3 using M16
        23/04/2019 15:36:15 - TestPlayer1 killed TestPlayer4 using M16
        23/04/2019 15:36:20 - TestPlayer1 killed TestPlayer5 using M16
        23/04/2019 15:36:25 - TestPlayer1 killed TestPlayer2 using M16
        23/04/2019 15:37:04 - TestPlayer2 killed TestPlayer1 using AK47
        23/04/2019 15:39:22 - Match 11348967 has ended
      `.trim();

      await request(app.getHttpServer()).post('/logs/process-text').send({ content: logContent });
    });

    it('should return global ranking', () => {
      return request(app.getHttpServer())
        .get('/ranking/global')
        .expect(200)
        .expect(res => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.ranking).toBeDefined();
          expect(res.body.data.totalPlayers).toBeGreaterThan(0);
        });
    });

    it('should return all matches', () => {
      return request(app.getHttpServer())
        .get('/ranking/matches')
        .expect(200)
        .expect(res => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBeGreaterThan(0);
        });
    });

    it('should return general stats', () => {
      return request(app.getHttpServer())
        .get('/ranking/stats')
        .expect(200)
        .expect(res => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.totalMatches).toBeGreaterThan(0);
          expect(res.body.data.totalPlayers).toBeGreaterThan(0);
          expect(res.body.data.totalKills).toBeGreaterThan(0);
        });
    });

    it('should return match ranking by game ID', async () => {
      const matchesResponse = await request(app.getHttpServer())
        .get('/ranking/matches')
        .expect(200);

      if (matchesResponse.body.length > 0) {
        const gameMatchId = matchesResponse.body[0].gameMatchId;

        return request(app.getHttpServer())
          .get(`/ranking/matches/game/${gameMatchId}`)
          .expect(200)
          .expect(res => {
            expect(res.body.gameMatchId).toBe(gameMatchId);
            expect(res.body.ranking).toBeDefined();
            expect(Array.isArray(res.body.ranking)).toBe(true);
          });
      }
    });

    it('should return 404 for non-existent match', () => {
      return request(app.getHttpServer())
        .get('/ranking/matches/game/nonexistent-match')
        .expect(404);
    });
  });

  describe('SpeedKiller Award Integration', () => {
    it('should award SpeedKiller for 5 kills within 1 minute', async () => {
      const logContent = [
        '01/01/2023 10:00:00 - New match 9999001 has started',
        '01/01/2023 10:00:10 - SpeedKiller killed Victim1 using M16',
        '01/01/2023 10:00:20 - SpeedKiller2 killed Victim2 using M16',
        '01/01/2023 10:00:10 - SpeedKiller killed Victim1 using M16',
        '01/01/2023 10:00:20 - SpeedKiller2 killed Victim2 using M16',
        '01/01/2023 10:00:10 - SpeedKiller killed Victim1 using M16',
        '01/01/2023 10:00:20 - SpeedKiller2 killed Victim2 using M16',
        '01/01/2023 10:00:10 - SpeedKiller killed Victim1 using M16',
        '01/01/2023 10:00:20 - SpeedKiller2 killed Victim2 using M16',
        '01/01/2023 10:00:10 - SpeedKiller killed Victim1 using M16',
        '01/01/2023 10:00:20 - SpeedKiller2 killed Victim2 using M16',
        '01/01/2023 10:00:10 - SpeedKiller killed Victim1 using M16',
        '01/01/2023 10:00:20 - SpeedKiller2 killed Victim2 using M16',
        '01/01/2023 10:05:00 - Match 9999001 has ended',
      ].join('\n');

      await request(app.getHttpServer())
        .post('/logs/process-text')
        .send({ content: logContent })
        .expect(201);

      const rankingResponse = await request(app.getHttpServer())
        .get('/ranking/matches/game/9999001')
        .expect(200);

      const speedKillerPlayer = rankingResponse.body.data.ranking.find(
        (player: any) => player.playerName === 'SpeedKiller',
      );

      expect(speedKillerPlayer).toBeDefined();
      expect(speedKillerPlayer.speedKillerAward).toBe(true);
      expect(speedKillerPlayer.frags).toBeGreaterThanOrEqual(5);
    });
  });

  describe('Friendly Fire Integration', () => {
    it('should award Friendly Fire to players who kill each other', async () => {
      const logContent = [
        '01/01/2023 11:00:00 - New match 9999003 has started',
        '01/01/2023 11:00:10 - FriendlyFire killed Player1 using M16',
        '01/01/2023 11:00:30 - FriendlyFire killed Player2 using M16',
        '01/01/2023 11:00:30 - FriendlyFire killed Player3 using M16',
        '01/01/2023 11:05:00 - Match 9999003 has ended',
      ].join('\n');

      await request(app.getHttpServer())
        .post('/logs/process-text')
        .send({ content: logContent })
        .expect(201);

      const rankingResponse = await request(app.getHttpServer())
        .get('/ranking/matches/game/9999003')
        .expect(200);

      const friendlyFirePlayer = rankingResponse.body.data.ranking.find(
        (player: any) => player.playerName === 'FriendlyFire',
      );

      expect(friendlyFirePlayer).toBeDefined();
      expect(friendlyFirePlayer.friendlyFireCount).toBeGreaterThan(0);
    });
  });

  describe('NoDeathAward Integration', () => {
    it('should award NoDeathAward to winner with no deaths', async () => {
      const logContent = [
        '01/01/2023 11:00:00 - New match 9999002 has started',
        '01/01/2023 11:00:10 - NoDeathHero killed Player1 using M16',
        '01/01/2023 11:00:20 - NoDeathHero killed Player2 using M16',
        '01/01/2023 11:00:30 - NoDeathHero killed Player3 using M16',
        '01/01/2023 11:00:40 - Player1 killed Player2 using AK47',
        '01/01/2023 11:05:00 - Match 9999002 has ended',
      ].join('\n');

      await request(app.getHttpServer())
        .post('/logs/process-text')
        .send({ content: logContent })
        .expect(201);

      const rankingResponse = await request(app.getHttpServer())
        .get('/ranking/matches/game/9999002')
        .expect(200);

      const champion = rankingResponse.body.data.ranking.find(
        (player: any) => player.playerName === 'NoDeathHero',
      );

      expect(champion).toBeDefined();
      expect(champion.position).toBe(1);
      expect(champion.deaths).toBe(0);
      expect(champion.noDeathAward).toBe(true);
    });
  });
});
