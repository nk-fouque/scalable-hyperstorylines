export function alertWarning(message) {
    console.warn(message)
    const alert = d3.select('.alert-container')
        .append('div')
        .attr('class', 'alert alert-warning alert-dismissible')
    alert.append('span')
        .html(message)
    alert.append('button')
        .attr('type', 'button')
        .attr('class', 'btn-close')
        .attr('data-bs-dismiss', 'alert')
        .attr('aria-label', 'Close')
        .style('pointer-events', 'all')
    setTimeout(() => {
        alert.remove()
    }, 5000)
}

export function alertError(message) {
    console.error(message)
    const alert = d3.select('.alert-container')
        .append('div')
        .attr('class', 'alert alert-danger alert-dismissible')
    alert.append('span')
        .html(message)
    alert.append('button')
        .attr('type', 'button')
        .attr('class', 'btn-close')
        .attr('data-bs-dismiss', 'alert')
        .attr('aria-label', 'Close')
        .style('pointer-events', 'all')
    setTimeout(() => {
        alert.remove()
    }, 5000)
}

export function alertInfo(message) {
    const alert = d3.select('.alert-container')
        .append('div')
        .attr('class', 'alert alert-info alert-dismissible')
    alert.append('span')
        .html(message)
    alert.append('button')
        .attr('type', 'button')
        .attr('class', 'btn-close')
        .attr('data-bs-dismiss', 'alert')
        .attr('aria-label', 'Close')
        .style('pointer-events', 'all')
    setTimeout(() => {
        alert.remove()
    }, 5000)
}