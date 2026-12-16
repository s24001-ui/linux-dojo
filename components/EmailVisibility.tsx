'use client'

import { useId, useState } from 'react'

export default function EmailVisibility({ email }: { email: string | null }) {
  const [visible, setVisible] = useState(false)
  const emailId = useId()

  return (
    <div className="flex items-center justify-between gap-3">
      <p id={emailId} className="font-bold" aria-live="polite">
        {visible ? email ?? '－' : '非表示'}
      </p>
      {email && (
        <button
          type="button"
          className="btn btn-sub !px-3 !py-1.5 text-sm"
          aria-controls={emailId}
          aria-expanded={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? '隠す' : '表示'}
        </button>
      )}
    </div>
  )
}
