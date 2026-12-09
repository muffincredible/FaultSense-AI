from crewai import Task
from textwrap import dedent

class MaintenanceTasks:
    def analyze_sensors_task(self, agent, sensor_data) -> Task:
        return Task(
            description=dedent(f"""
                Carefully examine the following real-time industrial sensor readings:
                {sensor_data}
                
                Analyze these parameters to detect any readings exceeding normal operating thresholds
                or showing abnormal spikes/drops. Report which sensors are in a critical state.
                
                Formatting rules:
                - Write the entire response in clear, professional English.
                - Use concise bullet points instead of Markdown tables.
                - Do NOT include placeholders such as [Signature], [Date], or [Name].
            """),
            expected_output="A concise preliminary anomaly report in English listing critical sensors and deviations using bullet points.",
            agent=agent
        )

    def generate_action_plan_task(self, agent, failure_type, shap_outputs) -> Task:
        return Task(
            description=dedent(f"""
                Synthesize the Data Analyst Agent's anomaly report, the predicted failure type, and 
                the following SHAP (feature importance) outputs to perform a root cause analysis:
                
                - Predicted Failure Type: {failure_type}
                - SHAP Feature Importance Values: {shap_outputs}
                
                Identify which sensor or engineered feature contributed most strongly to this failure prediction.
                Then, conclude the report with a clear, practical, step-by-step maintenance action plan 
                for field technicians.
                
                Formatting rules:
                - Write the entire report in clear, professional English.
                - Use clean bullet points and numbered steps; do NOT use Markdown tables.
                - Do NOT include template placeholders like [Signature], [Date], or [Technician Name].
            """),
            expected_output="A structured final report in English explaining the root cause and providing a numbered step-by-step action plan.",
            agent=agent
        )