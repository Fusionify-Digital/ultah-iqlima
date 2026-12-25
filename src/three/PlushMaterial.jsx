import { LITE, simpler } from './shared.js'

// Soft velvety material; light devices get the cheaper standard one.
export default function PlushMaterial(props) {
  return LITE ? <meshStandardMaterial {...simpler(props)} /> : <meshPhysicalMaterial {...props} />
}
