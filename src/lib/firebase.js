import { initializeApp } from 'firebase/app'
import { getAnalytics } from 'firebase/analytics'

const firebaseConfig = {
  apiKey: 'AIzaSyD4p9UTOTfezfP63AAb_3HHZD8kC0y2rPU',
  authDomain: 'valuewear-c09cd.firebaseapp.com',
  projectId: 'valuewear-c09cd',
  storageBucket: 'valuewear-c09cd.firebasestorage.app',
  messagingSenderId: '352528813546',
  appId: '1:352528813546:web:e4870dd8eb42c089a2b693',
  measurementId: 'G-SRDE76NVD1',
}

export const app = initializeApp(firebaseConfig)
export const analytics = getAnalytics(app)
