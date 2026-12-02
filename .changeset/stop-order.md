---
"@mark1russell7/collections": patch
---

The entry `./graph` has the new function `stopOrder`: the order of the stops of a trip, with a window of time and a dwell at each stop. It is the travelling salesman problem with time windows. Up to 9 stops, the search is exact. Above 9 stops, a local search gives the order with a lower bound and the gap to it. A stop that no order fits goes to `dropped`. The function does not throw for it. Each visit gives its arrival, its begin, its departure and its slack.
