import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

export const api = axios.create({
    baseURL,
    timeout: 60000,
    headers: {
        'Content-Type': 'application/json',
    },
})

function extractErrorMessage(data: unknown, fallback: string): string {
    if (typeof data === 'object' && data !== null && 'detail' in data) {
        const detail = (data as { detail?: unknown }).detail
        if (typeof detail === 'string' && detail.trim()) {
            return detail
        }
        if (Array.isArray(detail) && detail.length > 0) {
            const first = detail[0]
            if (typeof first === 'string') return first
            if (typeof first === 'object' && first !== null && 'msg' in first) {
                const msg = (first as { msg?: unknown }).msg
                if (typeof msg === 'string') return msg
            }
        }
    }
    return fallback
}

api.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
        if (axios.isAxiosError(error)) {
            const message = extractErrorMessage(
                error.response?.data,
                error.message || 'An unexpected API error occurred.',
            )
            return Promise.reject(new Error(message))
        }

        if (error instanceof Error) {
            return Promise.reject(error)
        }

        return Promise.reject(new Error('An unexpected error occurred.'))
    },
)
