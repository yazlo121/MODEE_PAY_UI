import React from "react"
import { useNavigate, useLocation, useParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import VerifyButton from "../components/VerifyButton"
import LogViewer from "../components/LogViewer"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Badge } from "../components/ui/badge"
import { Separator } from "../components/ui/separator"

function DetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams()
  const record = location.state?.record || null

  if (!record) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Record not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const tableColumnKeys = record._tableColumns || []
  const allFields = Object.keys(record).filter((k) => k !== "_tableColumns")
  const tableFields =
    tableColumnKeys.length > 0 ? tableColumnKeys : allFields.slice(0, 5)
  const detailFields = allFields.filter(
    (f) => !tableFields.includes(f) && f !== "body"
  )

  const formatValue = (field, value) => {
    if (value == null || value === "") return "N/A"
    if (field === "timestamp") {
      return new Date(value).toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    }
    return String(value)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)} className="gap-2 w-fit border-primary/30 text-primary hover:bg-primary/10 hover:text-primary">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-muted-foreground">Record</span>
          <Badge variant="secondary" className="font-mono bg-primary/15 text-primary border-primary/20">
            #{record.id}
          </Badge>
          <Badge
            variant={record.severity_text === "ERROR" ? "destructive" : "success"}
          >
            {record.severity_text}
          </Badge>
          <VerifyButton recordId={record.id} size="default" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-l-4 border-l-primary">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0">
            {tableFields.map((field, i) => (
              <div key={field}>
                {i > 0 && <Separator className="my-3" />}
                <div className="flex justify-between gap-4 py-1.5">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">
                    {field}
                  </span>
                  <span className="text-sm text-right break-all">
                    {formatValue(field, record[field])}
                  </span>
                </div>
              </div>
            ))}
            {detailFields
              .filter((f) => f !== "body")
              .map((field) => (
                <div key={field}>
                  <Separator className="my-3" />
                  <div className="flex justify-between gap-4 py-1.5">
                    <span className="text-sm font-medium text-muted-foreground shrink-0">
                      {field}
                    </span>
                    <span className="text-sm text-right break-all">
                      {formatValue(field, record[field])}
                    </span>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 border-l-4 border-l-info">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground">Log body</CardTitle>
          </CardHeader>
          <CardContent>
            <LogViewer body={record.body} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default DetailPage
