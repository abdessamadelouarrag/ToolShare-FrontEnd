import { Link } from 'react-router-dom'
import { EquipmentStatus } from './DataStates'

export function EquipmentCard({ equipment }) {
  return (
    <article className="catalogue-card">
      <div className="card-top">
        <span className="card-category">{equipment.categorie}</span>
        <EquipmentStatus equipment={equipment} />
      </div>
      <h2>
        <Link to={`/materiels/${equipment._id}`}>{equipment.nom}</Link>
      </h2>
      <p className="equipment-reference">{equipment.reference}</p>
      <p>{equipment.magasinId?.nom}</p>
      <Link className="card-link" to={`/materiels/${equipment._id}`}>
        Voir le matériel
      </Link>
    </article>
  )
}
