import hierarchicalAggregator from "./hierarchical.js";

export default function aggregatorFactory(dataset, dimension) {
    const aggregator = hierarchicalAggregator()
        .init(dimension.entity_type, dimension.levels, dimension.ignored_levels, dimension.aggregator_type)
    return aggregator
}