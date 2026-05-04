export const minVal = (array: number[]): number => {
    let min  = array[0];
    for (let i=0; i < array.length; i++) {
        if (array[i] < min) {
            min = array[i];
        }
    }
    return min
}

export const maxVal = (array: number[]): number => {
    let max = array[0];
    for (let i =0; i < array.length; i++) {
        if (array[i] > max) {
            max = array[i];
        }

    }
    return max
}
