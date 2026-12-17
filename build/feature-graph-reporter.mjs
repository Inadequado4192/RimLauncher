const FEATURE_PATH = /^src\/features\/([^/]+)/;

function getFeature(modulePath) {
    return FEATURE_PATH.exec(modulePath)?.[1];
}

function escapeDot(value) {
    return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

function getCyclicComponents(graph) {
    let nextIndex = 0;
    const indices = new Map();
    const lowLinks = new Map();
    const stack = [];
    const onStack = new Set();
    const components = [];

    function visit(feature) {
        indices.set(feature, nextIndex);
        lowLinks.set(feature, nextIndex);
        nextIndex += 1;
        stack.push(feature);
        onStack.add(feature);

        for (const dependency of graph.get(feature)) {
            if (!indices.has(dependency)) {
                visit(dependency);
                lowLinks.set(
                    feature,
                    Math.min(lowLinks.get(feature), lowLinks.get(dependency)),
                );
            } else if (onStack.has(dependency)) {
                lowLinks.set(feature, Math.min(lowLinks.get(feature), indices.get(dependency)));
            }
        }

        if (lowLinks.get(feature) !== indices.get(feature)) {
            return;
        }

        const component = [];
        let member;
        do {
            member = stack.pop();
            onStack.delete(member);
            component.push(member);
        } while (member !== feature);

        if (component.length > 1 || graph.get(feature).has(feature)) {
            components.push(component);
        }
    }

    for (const feature of graph.keys()) {
        if (!indices.has(feature)) {
            visit(feature);
        }
    }

    return components;
}

function findCyclePath(graph, component) {
    const allowed = new Set(component);
    const start = component[0];

    function visit(feature, path, visited) {
        for (const dependency of graph.get(feature)) {
            if (dependency === start && path.length > 1) {
                return [...path, start];
            }
            if (allowed.has(dependency) && !visited.has(dependency)) {
                const result = visit(
                    dependency,
                    [...path, dependency],
                    new Set([...visited, dependency]),
                );
                if (result) {
                    return result;
                }
            }
        }
        return null;
    }

    return visit(start, [start], new Set([start]));
}

export default function featureGraphReporter(cruiseResult) {
    const graph = new Map();

    for (const module of cruiseResult.modules ?? []) {
        const feature = getFeature(module.source);
        if (feature) {
            graph.set(feature, graph.get(feature) ?? new Set());
        }
    }

    for (const module of cruiseResult.modules ?? []) {
        const sourceFeature = getFeature(module.source);
        if (!sourceFeature) {
            continue;
        }

        for (const dependency of module.dependencies ?? []) {
            const targetFeature = getFeature(dependency.resolved);
            if (targetFeature && targetFeature !== sourceFeature) {
                graph.get(sourceFeature).add(targetFeature);
            }
        }
    }

    const cyclicFeatures = new Set();
    const cyclicEdges = new Set();
    const cycleLabels = [];

    for (const component of getCyclicComponents(graph)) {
        const componentSet = new Set(component);
        const path = findCyclePath(graph, component);
        if (path) {
            cycleLabels.push(
                `${[...component].sort().join(", ")} (${path.join(" -> ")})`,
            );
        }
        for (const feature of component) {
            cyclicFeatures.add(feature);
            for (const dependency of graph.get(feature)) {
                if (componentSet.has(dependency)) {
                    cyclicEdges.add(`${feature}\0${dependency}`);
                }
            }
        }
    }

    const lines = [
        "strict digraph feature_dependencies {",
        '  graph [rankdir="LR", splines="ortho", overlap="false", nodesep="0.16",',
        '    ranksep="0.18", fontname="Helvetica-bold", fontsize="9",',
        '    style="rounded,bold,filled", fillcolor="#242424", compound="true",',
        '    bgcolor="#121212", color="#444444", fontcolor="#E0E0E0",',
        `    label="${escapeDot(cycleLabels.length ? `Feature cycles: ${cycleLabels.join("; ")}` : "Feature dependencies")}",`,
        '    labelloc="t"];',
        '  node [shape="box", style="filled", height="0.2", color="#555555",',
        '    fillcolor="#242424", fontcolor="#E0E0E0", fontname="Helvetica", fontsize="9"];',
        '  edge [arrowhead="normal", arrowsize="0.5", penwidth="0.7",',
        '    color="#888888", fontname="Helvetica", fontsize="9", fontcolor="#BBBBBB"];',
        '  subgraph "cluster_src" {',
        '    label="src";',
        '    subgraph "cluster_src_features" {',
        '      label="features";',
    ];

    for (const feature of [...graph.keys()].sort()) {
        const isCyclic = cyclicFeatures.has(feature);
        lines.push(
            `      "src/features/${escapeDot(feature)}" [label="${escapeDot(feature)}", shape="box3d"${isCyclic ? ', color="#ff5555", fontcolor="#ff5555", penwidth="1"' : ""}];`,
        );
    }
    lines.push("    }", "  }");

    for (const feature of [...graph.keys()].sort()) {
        for (const dependency of [...graph.get(feature)].sort()) {
            const isCyclic = cyclicEdges.has(`${feature}\0${dependency}`);
            lines.push(
                `  "src/features/${escapeDot(feature)}" -> "src/features/${escapeDot(dependency)}"${isCyclic ? ' [color="#ff5555", fontcolor="#ff5555", penwidth="1"]' : ""};`,
            );
        }
    }

    lines.push("}");
    return { output: lines.join("\n"), exitCode: 0 };
}
