import type { ReactNode } from "react";
import { LinearProgress, Typography } from "@mui/joy";
import { Result } from "#features/base/shared";
import { useLocalize } from "#features/localization/renderer";
import { describeError } from "#features/overlays/renderer";

interface ResultViewProps<T, E> {
    result: Result<T, E> | undefined;
    children: (data: T) => ReactNode;
    loading?: ReactNode;
    renderError?: (error: E) => ReactNode;
}

export function ResultView<T, E>({ result, children, loading, renderError }: ResultViewProps<T, E>) {
    const t = useLocalize()
    if (!result) return <>{loading ?? <LinearProgress />}</>;
    if (!result.success) {
        return <>{renderError ? renderError(result.error) : <Typography color="danger">{t(describeError(result.error).text)}</Typography>}</>;
    }
    return <>{children(result.data)}</>;
}