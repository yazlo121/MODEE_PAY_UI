import React, { useState } from "react"
import { verifyRecord } from "../services/verificationApi"
import { useToast } from "../contexts/ToastContext"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "./ui/dialog"
import { Loader2, CheckCircle, XCircle, AlertCircle, ShieldCheck } from "lucide-react"

function VerifyButton({ recordId, size = "small" }) {
  const toast = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [phase, setPhase] = useState("idle") // idle | loading | success | unverified | error
  const [result, setResult] = useState(null)

  const handleVerifyClick = (e) => {
    e.stopPropagation()
    setModalOpen(true)
    setPhase("loading")
    setResult(null)
    runVerification()
  }

  const runVerification = async () => {
    try {
      const res = await verifyRecord(recordId)
      setResult(res)
      if (res.success && res.verified) {
        setPhase("success")
        toast.success("Record verified successfully")
      } else if (res.success && !res.verified) {
        setPhase("unverified")
        toast.error("Record not verified on blockchain")
      } else {
        setPhase("error")
        toast.error(res?.message || "Verification failed")
      }
    } catch {
      setPhase("error")
      setResult({ message: "Verification request failed." })
      toast.error("Verification request failed")
    }
  }

  const handleCloseModal = () => {
    setModalOpen(false)
    setPhase("idle")
    setResult(null)
  }

  const anchoredAt = result?.data?.anchoredAt || result?.data?.timestamp
  const formattedTime = anchoredAt
    ? new Date(anchoredAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "medium",
      })
    : null

  return (
    <>
      <Button
        variant="outline"
        size={size}
        className="gap-1.5"
        onClick={handleVerifyClick}
        title="Verify record on blockchain"
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        Verify
      </Button>

      <Dialog open={modalOpen} onOpenChange={(open) => !open && handleCloseModal()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-success" />
              Blockchain verification
            </DialogTitle>
          </DialogHeader>

          {phase === "loading" && (
            <div className="flex flex-col items-center justify-center py-8 gap-4">
              <Loader2 className="h-12 w-12 animate-spin text-success" />
              <p className="text-sm text-muted-foreground text-center">
                Checking whether this log is anchored on the blockchain…
              </p>
            </div>
          )}

          {phase === "success" && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3 rounded-xl bg-success/10 border border-success/20 p-4">
                <CheckCircle className="h-10 w-10 shrink-0 text-success" />
                <div>
                  <p className="font-semibold text-foreground">Successful verification</p>
                  <p className="text-sm text-muted-foreground">
                    This log is anchored on the blockchain.
                  </p>
                </div>
              </div>
              {formattedTime && (
                <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                    Blockchain anchoring timestamp
                  </p>
                  <p className="text-sm font-medium text-foreground">{formattedTime}</p>
                </div>
              )}
            </div>
          )}

          {(phase === "unverified" || phase === "error") && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3 rounded-xl bg-destructive/10 border border-destructive/20 p-4">
                {phase === "error" ? (
                  <AlertCircle className="h-10 w-10 shrink-0 text-destructive" />
                ) : (
                  <XCircle className="h-10 w-10 shrink-0 text-muted-foreground" />
                )}
                <div>
                  <p className="font-semibold text-foreground">
                    {phase === "error" ? "Verification failed" : "Not verified"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {result?.message ||
                      (phase === "unverified"
                        ? "This log is not anchored on the blockchain."
                        : "Something went wrong. Please try again.")}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <DialogClose asChild>
              <Button variant="outline" onClick={handleCloseModal}>
                Close
              </Button>
            </DialogClose>
            {phase === "success" && (
              <Button onClick={handleCloseModal}>Done</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default VerifyButton
