# Better Python Logging examples

Companion code for [Better Python Logging](https://www.kerryhatcher.com/better-python-logging/).
Restored from the [original repository revision](https://github.com/kerryhatcher/kerryhatcher.github.io/tree/c2b2fcc43bc0cce1725f4d21e131abd9a4ab34e9/examples/better-python-logging).
The scripts retain their original demonstrations; Watchtower uses its current parameter names.
The requirements list current direct dependencies rather than the old transitive dependency snapshot.

## Setup

From this directory, create a virtual environment with a supported Python version:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
```

## Run

- `python example1.py`: plain print statements.
- `print_setting=enable python example2.py`: environment-controlled output.
- `python example3.py`: Loguru console output and a rotating local `demo.log`.
- `python example4.py`: Loguru plus Amazon CloudWatch Logs. Configure AWS credentials,
  a region, and permissions to create/write the configured log group first.
  This example sends logs to AWS; it is not part of local smoke checks.

See [Watchtower's documentation](https://kislyuk.github.io/watchtower/) for AWS configuration.
Generated logs and the virtual environment are ignored by Git.
