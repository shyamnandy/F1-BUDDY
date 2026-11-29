"""LTTB downsampling (spec §8.4): charts never get more than max_points, and shape-defining points survive."""

from app.analytics.downsample import lttb_indices


def test_short_series_are_returned_whole():
    assert lttb_indices([0, 1, 2, 3], [5, 6, 7, 8], threshold=10) == [0, 1, 2, 3]


def test_three_points_keep_the_ends_and_the_spike_between_them():
    xs = list(range(10))
    ys = [100, 100, 100, 100, 312, 100, 100, 100, 100, 100]  # a speed trace with one spike at index 4
    assert lttb_indices(xs, ys, threshold=3) == [0, 4, 9]


def test_output_has_exactly_the_threshold_number_of_increasing_indices():
    xs = list(range(2000))
    ys = [(i * 37) % 101 for i in xs]

    indices = lttb_indices(xs, ys, threshold=150)

    assert len(indices) == 150
    assert indices[0] == 0 and indices[-1] == 1999
    assert all(a < b for a, b in zip(indices, indices[1:]))


def test_a_braking_dip_survives_heavy_downsampling():
    # 300 km/h down to 95 km/h at sample 600 and back: the minimum must remain visible.
    xs = list(range(1200))
    ys = [300 - max(0, 205 - abs(i - 600)) for i in xs]

    indices = lttb_indices(xs, ys, threshold=40)

    # LTTB keeps the shape, not necessarily the exact minimum sample: the dip must stay within 5 km/h.
    assert min(ys[i] for i in indices) <= 100


def test_missing_values_do_not_break_selection():
    xs = list(range(20))
    ys = [200] * 20
    ys[5] = None
    ys[12] = 90

    indices = lttb_indices(xs, ys, threshold=4)

    assert len(indices) == 4 and 12 in indices
