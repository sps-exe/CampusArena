import Face from './Face';

/** Two players and a coin: for the login pages, and (looking sad) where there is nothing to show. */
export default function Scene({ sad }) {
  const mood = sad ? 'sad' : 'happy';
  return <div className={`scene${sad ? ' scene-sad' : ''}`} aria-hidden="true"><Face player={{ name: 'Riya Menon' }} mood={mood} /><span className="coin">{sad ? '?' : ''}</span><Face player={{ name: 'Sam Player' }} mood={mood} /></div>;
}
