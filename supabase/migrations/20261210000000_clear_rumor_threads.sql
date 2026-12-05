-- ingest-feeds' first runs matched stories while squads were still loading, one club per run, so a
-- headline naming two players went to whichever club loaded first. Players a headline only
-- compares someone to ("the next Riccardo Calafiori") counted too. ingest-feeds now waits for every
-- squad and skips those players. This deletes what the first runs wrote, reports included (they
-- cascade), so every story is matched again once the squads have loaded.
delete from public.rumor_threads;
