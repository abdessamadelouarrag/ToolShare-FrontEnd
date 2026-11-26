import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FormField } from './FormField'
import { QueryState } from './DataStates'
import { getDisponibilite } from '../services/catalogueApi'

export function Availability({ equipment }) {
  const [start, setStart] = useState('')
  const [hours, setHours] = useState('1')
  const [period, setPeriod] = useState(null)
  const [error, setError] = useState('')

  const query = useQuery({
    queryKey: ['disponibilite', equipment._id, period],
    queryFn: ({ signal }) => getDisponibilite(equipment._id, period, signal),
    enabled: period !== null,
    staleTime: 0,
  })

  function submit(event) {
    event.preventDefault()
    setError('')
    const date = new Date(start)
    const duration = Number(hours)

    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now() || !Number.isFinite(duration) || duration <= 0) {
      setError('Choisissez une date future et une durée strictement positive.')
      return
    }

    const nextPeriod = { dateDebut: date.toISOString(), dureeHeures: duration }
    if (period?.dateDebut === nextPeriod.dateDebut && period?.dureeHeures === duration) {
      query.refetch()
    } else {
      setPeriod(nextPeriod)
    }
  }

  if (!equipment.actif || !equipment.disponible || !equipment.magasinId?.actif) {
    return (
      <section className="detail-panel">
        <h2>Vérifier une disponibilité</h2>
        <p>Ce matériel est actuellement indisponible.</p>
      </section>
    )
  }

  return (
    <section className="detail-panel">
      <h2>Vérifier une disponibilité</h2>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <FormField label="Date et heure de début" name="dateDebut" type="datetime-local"
          required value={start} onChange={event => {
            setStart(event.target.value)
            setPeriod(null)
          }} />
        <FormField label="Durée en heures" name="dureeHeures" type="number" min="0" step="any"
          required value={hours} onChange={event => {
            setHours(event.target.value)
            setPeriod(null)
          }} />
        <button className="button button-primary" disabled={query.isFetching} type="submit">
          {query.isFetching ? 'Vérification…' : 'Vérifier la disponibilité'}
        </button>
      </form>

      {period && query.isError && <QueryState query={query} />}
      {period && query.isSuccess && (
        <p className={`notice availability-result ${query.data.disponible ? 'notice-success' : 'notice-error'}`} role="status">
          {query.data.disponible
            ? 'Disponible pour la période demandée. La disponibilité peut changer avant la confirmation.'
            : 'Ce matériel n’est pas disponible pour cette période.'}
        </p>
      )}
    </section>
  )
}
