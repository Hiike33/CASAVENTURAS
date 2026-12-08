import { createGeoLanding } from '@/components/GeoLanding'

const landing = createGeoLanding('partners')

export const revalidate = 60
export const generateMetadata = landing.generateMetadata
export default landing.Page
