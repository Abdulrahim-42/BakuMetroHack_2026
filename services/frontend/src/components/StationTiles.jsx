import { useState } from 'react'
import Modal from './Modal.jsx'
import { formatStation as fmt } from '../utils.js'

export default function StationTiles({ stations, selected, onSelect }) {
  const [open, setOpen] = useState(false)

  function pick(id) {
    onSelect(id)
    setOpen(false)
  }

  return (
    <>
      <button className="tiles-trigger" onClick={() => setOpen(true)}>
        <span>{selected ? fmt(selected) : 'Select station'}</span>
        <span className="tiles-arrow">▼</span>
      </button>

      {open && (
        <Modal title="Select station" onClose={() => setOpen(false)}>
          <div className="modal-tiles">
            {stations.map(id => (
              <button
                key={id}
                className={`station-tile${selected === id ? ' selected' : ''}`}
                onClick={() => pick(id)}
              >
                {fmt(id)}
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
