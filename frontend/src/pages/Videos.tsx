import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { QuizItem, Video } from '../api/types'
import { useI18n } from '../store/i18n'
import { useSignLang } from '../store/signLang'
import { Loading, ErrorState, Alert } from '../components/StateViews'
import { VideoPlayer } from '../components/VideoPlayer'
import { QuizRunner } from '../components/QuizRunner'
import { Pic } from '../components/Pic'

// Lessons say which sign language they teach; older backends only have it in the title.
const isBisindo = (v: Video) => (v.lang ? v.lang === 'bisindo' : /bisindo/i.test(v.title))

export function Videos() {
  const { t } = useI18n()
  const lang = useSignLang()
  const [videos, setVideos] = useState<Video[] | null>(null)
  const [error, setError] = useState('')
  const [quiz, setQuiz] = useState<{ quizId: string; items: QuizItem[]; forTitle: string } | null>(null)
  const [readyQuizFor, setReadyQuizFor] = useState<Record<string, { quizId: string; items: QuizItem[] }>>({})

  function load() {
    setError('')
    setVideos(null)
    api.getVideos().then((r) => setVideos(r.videos.filter((v) => isBisindo(v) === (lang === 'bisindo')))).catch(() => setError(t('vid.errLoad')))
  }
  useEffect(() => { setQuiz(null); load() }, [lang])

  async function onEnded(v: Video) {
    const res = await api.completeVideo(v.id)
    setReadyQuizFor((m) => ({ ...m, [v.id]: res.quiz }))
    setVideos((vs) => vs?.map((x) => (x.id === v.id ? { ...x, completed: true } : x)) ?? vs)
  }

  if (quiz) {
    return (
      <div className="page studio-page">
        <QuizRunner
          quizId={quiz.quizId}
          items={quiz.items}
          title={`${t('vid.quizEyebrow')} · ${quiz.forTitle}`}
          onExit={() => {
            setQuiz(null)
            load()
          }}
        />
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-head page-head--pic">
        <Pic emoji="🎬" hue={330} size="lg" />
        <div>
          <div className="eyebrow">{t('vid.eyebrow')}</div>
          <h1>{t('vid.title', { lang: lang.toUpperCase() })}</h1>
          {!!videos?.length && <p>{t('vid.lead')}</p>}
        </div>
      </div>

      {error ? (
        <div className="card"><ErrorState message={error} onRetry={load} /></div>
      ) : !videos ? (
        <div className="card"><Loading /></div>
      ) : (
        videos.length === 0 ? (
          <div className="card center empty-videos">
            <div style={{ fontSize: 44 }} aria-hidden="true">🎬</div>
            <div className="card__title">{t('vid.none')}</div>
            <p className="muted">{t('vid.noneHint')}</p>
            <Link to="/learn/cards" className="btn btn--primary">{t('common.startLearning')}</Link>
          </div>
        ) :
        <div className="grid grid--2">
          {videos.map((v) => {
            const readyQuiz = readyQuizFor[v.id]
            return (
              <div className="card" key={v.id}>
                <div className="row row--between" style={{ marginBottom: 10 }}>
                  <div className="card__title">{v.title}</div>
                  <span className="pill">{v.type === 'letters' ? t('vid.letters') : v.type === 'numbers' ? t('vid.numbers') : t('vid.words')}</span>
                </div>
                <VideoPlayer video={v} onEnded={() => onEnded(v)} />
                {v.completed && <Alert kind="success">{t('vid.done')}</Alert>}
                {readyQuiz && (
                  <button
                    className="btn btn--accent btn--block"
                    onClick={() =>
                      setQuiz({
                        quizId: readyQuiz.quizId,
                        items: readyQuiz.items,
                        forTitle:
                          v.type === 'letters'
                            ? t('vid.quizLetters')
                            : v.type === 'numbers'
                              ? t('vid.quizNumbers')
                              : t('vid.quizWords'),
                      })
                    }
                  >
                    {t('vid.startQuiz')}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
