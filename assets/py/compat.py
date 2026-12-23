"""Compatibility layer for the in-browser runner (Pyodide).

The examples are written for scikit-learn 1.10 and statsmodels 0.15. Pyodide ships older builds, so before
running an example the browser imports this module, which translates the few newer arguments the examples use
into their older equivalents. Each translation prints a one-line note so nothing happens silently.
It is a no-op on library versions that already support the new arguments.
"""
import functools, inspect, sys

_notes = set()
def _note(msg):
    if msg not in _notes:
        _notes.add(msg)
        print(f"[browser compatibility] {msg}", file=sys.stderr)

def _has(fn, name):
    try:
        return name in inspect.signature(fn).parameters
    except (TypeError, ValueError):
        return True

# scikit-learn < 1.10: LogisticRegression has C, not alpha (alpha = 1/C)
try:
    import sklearn.linear_model as _lm
    _LR = _lm.LogisticRegression
    if not _has(_LR, "alpha"):
        _orig_init = _LR.__init__
        _sig = inspect.signature(_orig_init)
        @functools.wraps(_orig_init)
        def _init(self, *args, alpha=None, **kw):
            if alpha is not None:
                kw["C"] = 1.0 / alpha
                _note(f"LogisticRegression(alpha={alpha}) runs as C={1.0 / alpha:g} on scikit-learn {__import__('sklearn').__version__}")
                if kw.get("l1_ratio", 0) not in (0, 0.0) and "solver" not in kw:
                    kw["solver"] = "saga"
                    kw.setdefault("max_iter", 5000)
            _orig_init(self, *args, **kw)
        _init.__signature__ = _sig          # keep get_params()/clone() working with the original parameters
        _LR.__init__ = _init
except ImportError:
    pass
except Exception as e:  # pragma: no cover
    _note(f"LogisticRegression shim skipped: {e}")

# scikit-learn < 1.9: TargetEncoder(cv=...) must be an int; shuffle/random_state are separate arguments
try:
    import sklearn.preprocessing as _pp
    _TE = _pp.TargetEncoder
    _te_init = _TE.__init__
    _te_sig = inspect.signature(_te_init)
    @functools.wraps(_te_init)
    def _te(self, *args, cv=5, **kw):
        if not isinstance(cv, int) and hasattr(cv, "get_n_splits"):
            _note("TargetEncoder(cv=KFold(...)) runs as cv=n_splits with shuffle/random_state on this scikit-learn")
            kw.setdefault("shuffle", getattr(cv, "shuffle", True))
            kw.setdefault("random_state", getattr(cv, "random_state", None))
            cv = cv.get_n_splits()
        _te_init(self, *args, cv=cv, **kw)
    _te.__signature__ = _te_sig
    _TE.__init__ = _te
except ImportError:
    pass
except Exception as e:  # pragma: no cover
    _note(f"TargetEncoder shim skipped: {e}")

# Older scikit-learn: some curve displays take line styling as **kwargs, not curve_kwargs
try:
    import sklearn.metrics as _m, sklearn.calibration as _c
    for _cls in [getattr(_m, n, None) for n in ("RocCurveDisplay", "PrecisionRecallDisplay", "DetCurveDisplay")] + [_c.CalibrationDisplay]:
        if _cls is None:
            continue
        for _name in ("from_predictions", "from_estimator"):
            _f = getattr(_cls, _name).__func__
            if _has(_f, "curve_kwargs"):
                continue
            def _wrap(f, label):
                @functools.wraps(f)
                def g(cls, *a, curve_kwargs=None, **kw):
                    if curve_kwargs:
                        _note(f"{label}(curve_kwargs=...) passed as plain keyword arguments on this scikit-learn")
                        kw.update(curve_kwargs)
                    return f(cls, *a, **kw)
                return classmethod(g)
            setattr(_cls, _name, _wrap(_f, _cls.__name__))
except ImportError:
    pass
except Exception as e:  # pragma: no cover
    _note(f"curve display shim skipped: {e}")

# statsmodels < 0.15: adfuller has no result_object (it always returns the tuple)
try:
    import statsmodels.tsa.stattools as _st
    if not _has(_st.adfuller, "result_object"):
        _adf = _st.adfuller
        @functools.wraps(_adf)
        def adfuller(*a, result_object=None, **kw):
            return _adf(*a, **kw)
        _st.adfuller = adfuller
except ImportError:
    pass
except Exception as e:  # pragma: no cover
    _note(f"adfuller shim skipped: {e}")
