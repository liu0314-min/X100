"use server"

import { after } from 'next/server'
import { ContactFormData, ContactFormResponse } from './types'
import { logPostHog, flushPostHogLogs } from './posthog-logs'

/**
 * Validates contact form data
 * @param data The form data to validate
 * @returns An array of error messages, empty if valid
 */
function validateContactForm(data: ContactFormData): string[] {
  const errors: string[] = []

  if (!data.name?.trim()) {
    errors.push('Name is required')
  }

  if (!data.email?.trim()) {
    errors.push('Email is required')
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push('Invalid email format')
  }

  if (!data.subject?.trim()) {
    errors.push('Subject is required')
  }

  if (!data.message?.trim()) {
    errors.push('Message is required')
  } else if (data.message.length < 10) {
    errors.push('Message must be at least 10 characters long')
  }

  return errors
}

/**
 * Submits the contact form
 * @param data The form data to submit
 * @returns A response indicating success or failure
 */
export async function submitContactForm(data: ContactFormData): Promise<ContactFormResponse> {
  try {
    // Validate form data
    const errors = validateContactForm(data)
    if (errors.length > 0) {
      logPostHog('warn', 'Contact form validation failed', { error_count: errors.length })
      after(flushPostHogLogs)
      return {
        success: false,
        message: errors.join('\n')
      }
    }

    // TODO: Implement actual form submission logic here
    // For now, we'll just simulate a successful submission
    await new Promise(resolve => setTimeout(resolve, 1000))

    logPostHog('info', 'Contact form submitted')
    after(flushPostHogLogs)

    return {
      success: true,
      message: 'Thank you for your message! We will get back to you soon.'
    }
  } catch (error) {
    console.error('Error submitting contact form:', error)
    logPostHog('error', 'Contact form submission failed', {
      error_type: error instanceof Error ? error.name : 'unknown',
    })
    after(flushPostHogLogs)
    return {
      success: false,
      message: 'An error occurred while submitting the form. Please try again later.'
    }
  }
}
